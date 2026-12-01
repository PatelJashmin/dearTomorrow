import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";

import { Footer } from "./Footer.jsx";
import { Navbar } from "./Navbar.jsx";
import styles from "./Layout.module.css";

function AppLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main-content">
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className={styles.main} tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export { AppLayout };
