import { ExternalLink } from "lucide-react";
import { btn } from "@/patio-ui/react";
import type { GitlabIssues } from "@/types/gitlab.type";

/** La issue que se está votando: el centro de la pantalla. */
export const CurrentIssue = ({ issue, isOwner }: { issue?: GitlabIssues; isOwner: boolean }) => (
  <section aria-label="Issue en votación" className="pui-card pui-card--lg pui-card--forest grid gap-3">
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
      <p className="pui-text pui-text--sm pui-muted pui-num">
        Votando ahora{issue && <span className="font-semibold text-pui-accent"> · #{issue.iid}</span>}
      </p>
      {issue && (
        <a href={issue.web_url} target="_blank" rel="noopener noreferrer" className={btn("ghost", "sm", "-me-3")}>
          Abrir en GitLab
          <ExternalLink aria-hidden />
        </a>
      )}
    </div>
    <h2 className="pui-title pui-title--screen wrap-anywhere">
      {issue ? issue.title : isOwner ? "Elegí una issue de la lista" : "Esperando que elijan una issue"}
    </h2>
  </section>
);
