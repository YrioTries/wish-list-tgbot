import type { ReactNode } from "react";
import styles from "./PageHeading.module.css";

interface PageHeadingProps {
  title: ReactNode;
  actions?: ReactNode;
  search?: ReactNode;
  /** Preserve the typography of the existing standard and wish form headings. */
  size?: "discovery" | "standard" | "wish";
}

/** A page title, optional section actions, and its single contextual search. */
export function PageHeading({
  title,
  actions,
  search,
  size = "discovery",
}: PageHeadingProps) {
  return (
    <header
      className={styles.header}
      data-page-heading
      data-has-search={Boolean(search)}
      data-has-actions={Boolean(actions)}
    >
      <h1 className={styles.title} data-page-title data-size={size}>
        {title}
      </h1>
      {search && (
        <div className={styles.search} data-page-search-row>
          {search}
        </div>
      )}
      {actions && (
        <div className={styles.actions} data-page-actions>
          {actions}
        </div>
      )}
    </header>
  );
}
