import { ExternalLink, ListChecks, ListTodo, RefreshCw } from "lucide-react";
import { Button, Empty } from "@/patio-ui/react";
import type { GitlabIssues } from "@/types/gitlab.type";

type IssueListProps = {
  issues: GitlabIssues[];
  selected: number | null;
  isOwner: boolean;
  hasIteration: boolean;
  onSelect: (iid: number) => void;
  onChangeIteration: () => void;
};

/** Issues de la iteración que todavía no tienen peso. */
export const IssueList = ({ issues, selected, isOwner, hasIteration, onSelect, onChangeIteration }: IssueListProps) => (
  <section aria-labelledby="sin-peso">
    <div className="pui-section-head">
      <h2 id="sin-peso" className="pui-title pui-title--sm flex items-center gap-2">
        Issues sin peso
        <span className="pui-count">{issues.length}</span>
      </h2>
      {isOwner && hasIteration && (
        <Button variant="ghost" size="sm" onClick={onChangeIteration}>
          <RefreshCw aria-hidden />
          Cambiar iteración
        </Button>
      )}
    </div>
    {issues.length === 0 ? (
      <div className="pui-card pui-card--flush">
        <Empty
          small
          icon={hasIteration ? <ListChecks /> : <ListTodo />}
          title={hasIteration ? "No quedan issues sin peso" : "Sin iteración conectada"}
          actions={
            isOwner &&
            !hasIteration && (
              <Button variant="outline" onClick={onChangeIteration}>
                Elegir iteración
              </Button>
            )
          }
        >
          {hasIteration
            ? "Ya estimaron toda la iteración."
            : isOwner
              ? "Traé las issues de GitLab para guardar el peso que voten."
              : "Quien creó la sala puede traer las issues de GitLab."}
        </Empty>
      </div>
    ) : (
      <ul className="pui-list pui-list--card max-h-96 overflow-y-auto">
        {issues.map((issue) => {
          const content = (
            <>
              <span className="pui-num w-12 shrink-0 text-pui-sm opacity-80">#{issue.iid}</span>
              <span className="pui-row__body">
                <span className="line-clamp-3 leading-snug font-medium">{issue.title}</span>
              </span>
            </>
          );
          const isSelected = selected === issue.iid;
          return (
            <li key={issue.iid} className="relative">
              {isOwner ? (
                <button
                  type="button"
                  className="pui-row pui-row--dense pe-14"
                  aria-current={isSelected}
                  title={issue.title}
                  onClick={() => onSelect(issue.iid)}
                >
                  {content}
                </button>
              ) : (
                <div className="pui-row pui-row--dense pe-14" aria-current={isSelected} title={issue.title}>
                  {content}
                </div>
              )}
              <a
                href={issue.web_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Abrir #${issue.iid} en GitLab`}
                title="Abrir en GitLab"
                className="pui-iconbtn absolute top-1/2 right-1.5 -translate-y-1/2"
              >
                <ExternalLink aria-hidden />
              </a>
            </li>
          );
        })}
      </ul>
    )}
  </section>
);
