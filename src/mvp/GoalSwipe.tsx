import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Icon } from "../components/Icon";
import m from "./mvp.module.css";

type Direction = "left" | "right";
type Gesture = {
  id: number;
  x: number;
  y: number;
  offset: number;
  axis?: "x" | "y";
};

const actionWidth = 64;
const activationDistance = 10;

export const GoalSwipe = ({ children, open, onOpen, archive, remove, finish, fullRemove, fullFinish }: {
  children: ReactNode;
  open: Direction | null;
  onOpen: (direction: Direction | null) => void;
  archive?: () => void;
  remove: () => void;
  finish?: () => void;
  fullRemove: () => void;
  fullFinish: () => void;
}) => {
  const row = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const suppressClick = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);
  const leftWidth = actionWidth * (archive ? 2 : 1);
  const rest = open === "left" ? -leftWidth : open === "right" ? actionWidth : 0;
  const offset = drag ?? rest;

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: globalThis.PointerEvent) => {
      if (!row.current?.contains(event.target as Node)) onOpen(null);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, onOpen]);

  const start = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return;
    suppressClick.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, offset: rest };
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (!current.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= activationDistance) {
      current.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (current.axis === "x") {
        suppressClick.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        onOpen(null);
      }
    }
    if (current.axis === "x") {
      const width = event.currentTarget.clientWidth;
      setDrag(Math.max(-width, Math.min(finish ? width : 0, current.offset + dx)));
    }
  };

  const end = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    gesture.current = null;
    setDrag(null);
    if (current.axis !== "x") return;
    if (cancelled) {
      onOpen(current.offset < 0 ? "left" : current.offset > 0 ? "right" : null);
      return;
    }

    const dx = event.clientX - current.x;
    const distance = current.offset + dx;
    const width = event.currentTarget.clientWidth;
    const threshold = Math.min(width * 0.9, Math.max(leftWidth + 32, Math.min(width * 0.65, 320)));
    if (dx <= -32 && distance <= -threshold) fullRemove();
    else if (finish && dx >= 32 && distance >= threshold) fullFinish();
    else if (distance <= -leftWidth / 3) onOpen("left");
    else if (finish && distance >= actionWidth / 3) onOpen("right");
  };

  return (
    <div ref={row} className={m.swipeRow}
      onDragStart={event => event.preventDefault()}
      onPointerDown={start} onPointerMove={move} onPointerUp={event => end(event)}
      onPointerCancel={event => end(event, true)} onLostPointerCapture={event => { if (event.target === event.currentTarget) end(event, true); }}
      onKeyDown={event => { if (event.key === "Escape" && open) onOpen(null); }}
      onClickCapture={event => {
        if (event.detail === 0 || !(event.target as Element).closest("a") || (!suppressClick.current && !open)) return;
        event.preventDefault();
        event.stopPropagation();
        onOpen(null);
      }}>
      {finish && <div className={m.swipeActions} inert={open !== "right"} aria-hidden={open !== "right"}
        style={{ clipPath: `inset(0 calc(100% - ${Math.max(0, offset)}px) 0 0)` }}>
        <button type="button" className={m.swipeAction} aria-label="Завершить цель" title="Завершить цель"
          onClick={finish}><Icon name="check" /></button>
      </div>}
      <div className={`${m.swipeActions} ${m.swipeEnd}`} inert={open !== "left"} aria-hidden={open !== "left"}
        style={{ clipPath: `inset(0 0 0 calc(100% - ${Math.max(0, -offset)}px))` }}>
        {archive && <button type="button" className={m.swipeAction} aria-label="Архивировать" title="Архивировать"
          onClick={archive}><Icon name="archive" /></button>}
        <button type="button" className={`${m.swipeAction} ${m.swipeDelete}`} aria-label="Удалить цель"
          title="Удалить цель" onClick={remove}><Icon name="trash" /></button>
      </div>
      <div className={m.swipeContent} data-dragging={drag !== null ? "" : undefined}
        style={{ transform: offset ? `translateX(${offset}px)` : undefined }}>
        {children}
      </div>
    </div>
  );
};
