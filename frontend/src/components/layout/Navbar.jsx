import { Link, NavLink } from "react-router";

import styles from "./Layout.module.css";

function Navbar() {
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <Link className={styles.brand} to="/">
          <span className={styles.mark} aria-hidden="true" />
          Dear Tomorrow
        </Link>
        <nav className={styles.nav} aria-label="Main navigation">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/compose">Write a Letter</NavLink>
          <NavLink to="/vault">Letter Vault</NavLink>
        </nav>
      </div>
    </header>
  );
}

export { Navbar };
