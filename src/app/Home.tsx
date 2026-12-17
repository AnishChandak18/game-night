import { useEffect } from "react";
import { APP_NAME } from "../core/appInfo.ts";
import styles from "./Home.module.css";

export function Home() {
  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  return (
    <main className={styles.screen}>
      <h1 className={styles.title}>{APP_NAME}</h1>
      <p className={styles.lede}>Party games for one phone, passed around the room.</p>
    </main>
  );
}
