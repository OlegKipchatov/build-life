import { Link, Outlet, createHashHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { Icon } from "../components/Icon";
import { Calendar, GoalDetail, Goals, Profile, Settings } from "./screens";
import { MvpStore, useMvp } from "./store";
import s from "../App.module.css";

const sections = [
  { to: "/", label: "Цели", icon: "milestones" },
  { to: "/calendar", label: "Календарь", icon: "calendar" },
  { to: "/profile", label: "Профиль", icon: "profile" },
] as const;

const Shell = () => {
  const { error } = useMvp();
  const navigation = () => sections.map(({ to, label, icon }) => (
    <Link key={to} to={to} className={s.navLink} activeOptions={{ exact: true, includeSearch: false }}
      activeProps={{ className: `${s.navLink} ${s.active}` }}>
      <Icon name={icon} />
      <span>{label}</span>
    </Link>
  ));
  return (
    <div className={s.app}>
      <aside className={s.sidebar}>
        <Link to="/" className={s.brand}>
          <img src={`${import.meta.env.BASE_URL}buildlife-icon.png`} alt="" />
          <span>BuildLife</span>
        </Link>
        <nav aria-label="Основная навигация">{navigation()}</nav>
      </aside>
      <main className={s.main}>
        {error && <p role="alert" className={s.error}>{error}</p>}
        <Outlet />
      </main>
      <nav className={s.bottomNav} aria-label="Нижняя навигация">{navigation()}</nav>
    </div>
  );
};

const root = createRootRoute({
  component: Shell,
  notFoundComponent: () => <p>Страница не найдена. <Link to="/">К списку целей</Link></p>,
});

const goals = createRoute({ getParentRoute: () => root, path: "/", component: Goals });
const detail = createRoute({ getParentRoute: () => root, path: "/goals/$goalId", component: GoalDetail });
const calendar = createRoute({ getParentRoute: () => root, path: "/calendar", component: Calendar });
const profile = createRoute({ getParentRoute: () => root, path: "/profile", component: Profile });
const settings = createRoute({ getParentRoute: () => root, path: "/settings", component: Settings });

const router = createRouter({
  routeTree: root.addChildren([goals, detail, calendar, profile, settings]),
  history: createHashHistory(),
  scrollRestoration: true,
});

export const Mvp = () => <MvpStore><RouterProvider router={router} /></MvpStore>;
