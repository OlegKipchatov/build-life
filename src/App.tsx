import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { useStore } from "./store";
import { level } from "./model";
import { Editors } from "./components/Editors";
import { Icon } from "./components/Icon";
import { Progress } from "./components/Common";
import s from "./App.module.css";

export const App = () => {
  const { data, error, ui } = useStore();
  const path = useRouterState({ select: (state) => state.location.pathname });
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [path]);
  const items = [
    { to: "/", name: ui("Задачи", "Tasks"), icon: "tasks" },
    { to: "/milestones", name: ui("Вехи", "Milestones"), icon: "milestones" },
    { to: "/profile", name: ui("Профиль", "Profile"), icon: "profile" },
  ] as const;
  const nav = () =>
    items.map((item) => (
      <Link
        key={item.to}
        to={item.to}
        aria-label={item.name}
        title={item.name}
        activeOptions={{ exact: item.to === "/" }}
        className={s.navLink}
        activeProps={{
          className: `${s.navLink} ${s.active}`,
          "aria-current": "page",
        }}
      >
        <Icon name={item.icon} />
        <span>{item.name}</span>
      </Link>
    ));
  return (
    <div className={s.app}>
      <aside className={s.sidebar}>
        <Link to="/" className={s.brand} aria-label="BuildLife">
          <img src={`${import.meta.env.BASE_URL}buildlife-icon.png`} alt="" />
          <span>BuildLife</span>
        </Link>
        <span className={s.navLabel}>{ui("Моё пространство", "My space")}</span>
        <nav aria-label={ui("Основная навигация", "Main navigation")}>
          {nav()}
        </nav>
        <footer>
          <Link
            to="/settings"
            aria-label={ui("Настройки", "Settings")}
            title={ui("Настройки", "Settings")}
            className={s.navLink}
            activeProps={{
              className: `${s.navLink} ${s.active}`,
              "aria-current": "page",
            }}
          >
            <Icon name="settings" />
            <span>{ui("Настройки", "Settings")}</span>
          </Link>
          <Link
            to="/profile"
            className={s.sideProfile}
            aria-label={ui("Открыть профиль", "Open profile")}
          >
            <div className={s.sideIdentity}>
              <span className={s.smallAvatar}>
                {data.name.slice(0, 1).toUpperCase()}
              </span>
              <span>
                <strong>{data.name}</strong>
                <small>
                  {ui("Уровень", "Level")} {level(data.xp)}
                </small>
              </span>
            </div>
            <div className={s.sideProgress}>
              <Progress value={data.xp % 100} />
              <small>{data.xp % 100} / 100 XP</small>
            </div>
          </Link>
        </footer>
      </aside>
      <main className={s.main}>
        <div className={s.topline}>
          <span>
            {new Intl.DateTimeFormat(data.language, {
              weekday: "long",
              day: "numeric",
              month: "long",
            }).format(new Date())}
          </span>
          <Link to="/settings" aria-label={ui("Настройки", "Settings")}>
            <Icon name="settings" />
          </Link>
        </div>
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
        <Outlet />
      </main>
      <nav
        className={s.bottomNav}
        aria-label={ui("Нижняя навигация", "Bottom navigation")}
      >
        {nav()}
      </nav>
      <Editors />
    </div>
  );
};
