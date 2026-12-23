import { Component, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../i18n/LocaleContext";

export function PageLoading() {
  const { t } = useLocale();
  return <p className="page-state page-state--loading" role="status" data-page-loading>{t("page.loading")}</p>;
}

export function NotFound() {
  const { t } = useLocale();
  return <section className="page-state">
    <h1>{t("page.notFoundTitle")}</h1>
    <p>{t("page.notFoundBody")}</p>
    <p className="page-state-actions">
      <Link to="/studio">{t("page.openStudio")}</Link>
      <Link to="/learning">{t("sidebar.learningMode")}</Link>
    </p>
  </section>;
}

function PageFailed() {
  const { t } = useLocale();
  return <section className="page-state" role="alert">
    <h1>{t("page.failedTitle")}</h1>
    <p>{t("page.failedBody")}</p>
    <button type="button" onClick={() => window.location.reload()}>{t("page.reload")}</button>
  </section>;
}

/** Keeps the sidebar usable when a page crashes or its files cannot be downloaded. */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <PageFailed /> : this.props.children; }
}
