import { useParams, useNavigate } from "react-router-dom";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { useEffect, useState, useCallback, useMemo } from "react";
import { api, socket } from "../../services/api";
import { Button } from "@/components/ui/button";
import JSConfetti from "js-confetti";
import type { User } from "@/types/user.type";
import { useAuth } from "@/context/auth-context";
import { ModalGitlabIterations } from "./modal-gitlab-iterations";
import type {
  Gitlab,
  GitlabIssues,
  GitlabIteration,
} from "@/types/gitlab.type";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AppHeader } from "@/components/patio/app-header";
import { getInitials } from "@/components/patio/patio-mark";
const jsConfetti = new JSConfetti();

const fibonacciCards = ["1", "2", "3", "5", "8", "13"];

export const RoomPage = () => {
  const { roomId } = useParams<{ roomId: string; roomName: string }>();
  const navigate = useNavigate();
  const [users, setUsers] = useState<Array<User>>([]);
  const [informGitlab, setInformGitlab] = useState<Gitlab | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>("");
  const [selectedIssue, setSelectedIssue] = useState<number | null>(null);
  const [votes, setVotes] = useState<
    { data: string[]; sum: number } | undefined
  >();
  const [ownerId, setOwnerId] = useState();
  const [roomName, setRoomName] = useState();
  const [weight, setWeight] = useState<number | null>(null);
  const [showIterations, setShowIterations] = useState(false);
  const { user } = useAuth();
  const userId = user?.id;
  const username = user?.name;

  const onSelectedCard = useCallback(
    (value: string) => {
      setSelectedCard(value);
      socket.emit("vote", { roomId, userId, vote: value });
    },
    [userId, roomId]
  );

  useEffect(() => {
    if (!roomId) {
      navigate("/");
      return;
    }

    const getRoom = async () => {
      const response = await api.getRoom(roomId);
      if (response?.error) {
        navigate("/");
        return;
      }
      if (response?.informGitlab) {
        setInformGitlab(response.informGitlab);
      }

      const findUser = response.users.find(
        (user: { id: number }) => user.id === userId
      );

      if (!findUser) {
        api.joinRoom(roomId, username!, userId!).then((res) => {
          if (!res.id) {
            navigate("/");
            return;
          }
          window.location.reload();
        });
        return;
      }
      if (findUser && findUser.vote) {
        setSelectedCard(findUser.vote);
      }
      setSelectedIssue(response.selectedIssueIid);
      setRoomName(response.name);
      setOwnerId(response.ownerId);
    };
    getRoom();
    socket.emit("joinRoom", { roomId });
  }, [roomId, username, navigate, userId]);

  useEffect(() => {
    socket.on("userJoined", (userList) => {
      setUsers(
        userList.map((user: User) => ({
          ...user,
          avatar: "/placeholder.svg?height=40&width=40",
        }))
      );
    });

    socket.on("userVoted", (vote) => {
      setUsers((current) => {
        return current.map((c) => {
          if (c.id === vote.userId) {
            c.voted = vote.hasVoted;
          }
          return c;
        });
      });
    });

    socket.on("votesRevealed", (res) => {
      const data = res.users
        .filter((r: { vote: string }) => r.vote !== "120")
        ?.map((r: { vote: unknown }) => r.vote);

      const sum = data?.length
        ? data.reduce((acc: number, vote: string) => acc + Number(vote), 0)
        : 0;

      const dataVotes = {
        data,
        sum: Number.isNaN(sum / data.length)
          ? 0
          : Number((sum / data.length).toFixed(2)),
      };
      setVotes(dataVotes);
      jsConfetti.addConfetti({ confettiColors: ["#68F12B", "#C4FF6B", "#FAB700", "#F65500", "#245535", "#F4F3EB"] });
    });

    socket.on("votesReset", () => {
      setSelectedCard(null);
      setVotes(undefined);
      setUsers((current) => {
        return current.map((c) => {
          c.voted = false;
          return c;
        });
      });
    });

    socket.on("updateInformGitlab", (res) => {
      if (res.informGitlab) {
        setInformGitlab(res.informGitlab);
        toast.success("Lista de issues actualizada");
      }
    });

    socket.on("updateSelectedIssue", (res) => {
      setSelectedIssue(res.selectedIssueIid);
    });

    socket.on("roomRemoved", () => {
      navigate("/");
    });

    return () => {
      socket.off("userJoined");
      socket.off("userVoted");
      socket.off("votesRevealed");
      socket.off("votesReset");
    };
  }, [roomId, navigate, username]);

  const isOwner = useMemo(() => {
    return userId === ownerId;
  }, [ownerId, userId]);

  const onRevealed = useCallback(() => {
    if (votes) {
      setVotes(undefined);
      return;
    }
    socket.emit("revealVotes", { roomId });
  }, [votes, roomId]);

  const onResetVotes = useCallback(() => {
    socket.emit("resetVotes", { roomId });
  }, [roomId]);

  const onFinishedConnectGitlab = useCallback(
    (iteration: GitlabIteration, issues: GitlabIssues[]) => {
      socket.emit("informGitlab", {
        roomId,
        iteration,
        issues: issues.map(
          ({
            created_at,
            description,
            iid,
            title,
            updated_at,
            web_url,
            weight,
            project_id,
          }) => ({
            created_at,
            description,
            iid,
            title,
            updated_at,
            web_url,
            weight,
            project_id,
          })
        ),
      });
    },
    [roomId]
  );

  const onSetWeight = useCallback(
    async (value: number) => {
      if (!selectedIssue || !user || !isOwner) {
        return;
      }

      const project_id = informGitlab?.issues.find(
        (issue) => issue.iid === selectedIssue
      )?.project_id;

      const res = await api.updateWeight(
        user.accessToken,
        project_id!,
        selectedIssue,
        value
      );

      if (res) {
        socket.emit("setWeight", {
          roomId,
          issueIid: selectedIssue,
          weight: value,
        });
        onResetVotes();
      }
    },
    [roomId, selectedIssue, informGitlab?.issues, user, isOwner, onResetVotes]
  );

  const handleSelectedIssue = useCallback(
    (issueIid: number) => {
      setSelectedIssue(issueIid);
      socket.emit("setSelectedIssue", { roomId, issueIid });
    },
    [roomId]
  );


  const copyRoomId = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(roomId ?? "");
      toast.success("ID de la sala copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  }, [roomId]);

  const pendingIssues = useMemo(
    () => informGitlab?.issues?.filter((issue) => !issue.weight) ?? [],
    [informGitlab?.issues]
  );
  const currentIssue = useMemo(
    () => informGitlab?.issues?.find((issue) => issue.iid === selectedIssue),
    [informGitlab?.issues, selectedIssue]
  );
  const votedCount = users.filter((p) => p.voted).length;
  const hasConsensus = Boolean(votes?.data.length) && Boolean(votes?.data.every((v) => v === votes.data[0]));
  const pickedLabel = !selectedCard
    ? "[ Elegí una carta ]"
    : selectedCard === "120"
      ? "[ Pasaste el turno ]"
      : `[ Elegiste ${selectedCard} ]`;

  return (
    <div className="min-h-screen bg-tinta text-crema">
      <AppHeader active="poker" />

      {/* Encabezado de la sala */}
      <section className="mx-auto flex max-w-[1440px] flex-wrap items-end justify-between gap-6 border-b border-panel px-[clamp(16px,2.2vw,32px)] pb-6 pt-10">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="meta flex flex-wrap gap-4 text-gris">
            <span>[ Sala · {roomId} ]</span>
            {informGitlab?.iteration.iid ? <span>Iteración #{informGitlab.iteration.iid}</span> : null}
            <span className="text-neon">● En vivo</span>
          </div>
          <h1 className="m-0 break-words font-display text-[clamp(44px,6vw,88px)] font-black uppercase leading-[0.88] tracking-[-0.02em]">
            {roomName ?? "Planning Poker"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline-dark" className="font-mono text-xs font-normal" onClick={copyRoomId}>
            <Copy className="size-3.5" />
            Copiar ID
          </Button>
          <span className="inline-flex h-11 items-center rounded-full border border-linea px-5 font-mono text-xs uppercase">
            {String(users.length).padStart(2, "0")} personas
          </span>
          {isOwner && (
            <Button
              variant="destructive"
              className="font-mono text-xs font-normal text-naranja-suave"
              onClick={() => socket.emit("closeRoom", { roomId })}
            >
              Cerrar sala
            </Button>
          )}
        </div>
      </section>

      <main className="mx-auto flex max-w-[1440px] flex-wrap items-start gap-8 px-[clamp(16px,2.2vw,32px)] pb-16 pt-8">
        <div className="flex min-w-0 flex-[999_1_640px] flex-col gap-8">
          {/* Issue actual + lista de la iteración */}
          <div className="flex flex-wrap gap-px border border-panel bg-panel">
            <div className="flex min-w-0 flex-[3_1_360px] flex-col gap-4 bg-kraft p-6 text-tinta">
              <div className="meta flex justify-between gap-4">
                <span>[ Votando ahora ]</span>
                {currentIssue && (
                  <a
                    href={currentIssue.web_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-bosque hover:underline"
                  >
                    Abrir en GitLab <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
              {currentIssue ? (
                <>
                  <span className="font-mono text-sm">#{currentIssue.iid}</span>
                  <h2 className="m-0 font-display text-4xl font-black uppercase leading-none">{currentIssue.title}</h2>
                </>
              ) : (
                <h2 className="m-0 font-display text-4xl font-black uppercase leading-none text-gris-oscuro">
                  {isOwner ? "Elegí una issue de la lista" : "Esperando que el dueño elija una issue"}
                </h2>
              )}
              <div aria-hidden="true" className="mt-auto h-3 bg-barras opacity-70" />
            </div>

            <div className="flex min-w-0 flex-[2_1_280px] flex-col bg-tinta">
              <div className="meta flex items-center justify-between border-b border-panel px-4 py-3.5 text-[11px] text-gris">
                <span>Sin peso · {String(pendingIssues.length).padStart(2, "0")}</span>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setShowIterations(true)}
                    className="inline-flex items-center gap-1.5 uppercase hover:text-neon"
                  >
                    Cambiar <RefreshCw className="size-3" />
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {pendingIssues.length === 0 && (
                  <p className="meta m-0 px-4 py-6 text-gris">
                    {informGitlab?.iteration.iid ? "[ No quedan issues sin peso ]" : "[ Sin iteración conectada ]"}
                  </p>
                )}
                {pendingIssues.map((issue) => {
                  const isSelected = selectedIssue === issue.iid;
                  return (
                    <div
                      key={issue.iid}
                      className={cn(
                        "flex items-center border-l-4",
                        isSelected ? "border-neon bg-panel" : "border-transparent hover:bg-panel",
                      )}
                    >
                      <button
                        type="button"
                        disabled={!isOwner}
                        onClick={() => handleSelectedIssue(issue.iid)}
                        title={issue.title}
                        className="flex min-w-0 flex-1 items-baseline gap-3 py-3 pl-4 text-left text-[15px] font-semibold disabled:cursor-default"
                      >
                        <span className={cn("font-mono text-xs", isSelected ? "text-neon" : "text-gris")}>
                          #{issue.iid}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                      </button>
                      <a
                        href={issue.web_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir #${issue.iid} en GitLab`}
                        className="flex size-11 shrink-0 items-center justify-center text-gris hover:text-neon"
                      >
                        <ExternalLink className="size-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Cartas */}
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3 className="m-0 font-display text-[32px] font-black uppercase">Tu estimación</h3>
              <span className="meta text-gris">{pickedLabel}</span>
            </div>
            <div className="flex flex-wrap items-end gap-3.5 pt-3">
              {fibonacciCards.map((card) => {
                const isPicked = selectedCard === card;
                return (
                  <button
                    key={card}
                    type="button"
                    aria-pressed={isPicked}
                    disabled={Boolean(votes)}
                    onClick={() => onSelectedCard(card)}
                    className={cn(
                      "flex h-[136px] w-24 flex-col items-center justify-between border border-tinta p-2.5 font-display text-tinta transition-transform disabled:cursor-not-allowed disabled:opacity-60",
                      isPicked
                        ? "-translate-y-3 -rotate-3 bg-neon shadow-carta"
                        : "bg-crema enabled:hover:-translate-y-1.5",
                    )}
                  >
                    <span className="self-start font-mono text-[11px]">{card}</span>
                    <span className="text-[52px] font-black leading-none">{card}</span>
                    <span className="self-end font-mono text-[11px]">PTS</span>
                  </button>
                );
              })}
              <button
                type="button"
                aria-pressed={selectedCard === "120"}
                disabled={Boolean(votes)}
                onClick={() => onSelectedCard("120")}
                className={cn(
                  "h-[136px] border border-dashed px-5 font-mono text-xs uppercase disabled:cursor-not-allowed disabled:opacity-60",
                  selectedCard === "120" ? "border-neon text-neon" : "border-gris text-crema hover:border-crema",
                )}
              >
                Pasar turno
              </button>
            </div>
          </div>

          {/* Resultados */}
          {votes && (
            <div className="relative mt-3 flex flex-wrap bg-crema text-tinta">
              <span
                aria-hidden="true"
                className="absolute -top-5 right-7 flex size-[92px] -rotate-12 items-center justify-center rounded-full border-2 border-dashed border-bosque bg-crema text-center font-mono text-xs uppercase leading-[15px] text-bosque"
              >
                {hasConsensus ? (
                  <>
                    Hay
                    <br />
                    consenso
                  </>
                ) : (
                  <>
                    Sin
                    <br />
                    consenso
                  </>
                )}
              </span>
              <div className="flex flex-[1_1_200px] flex-col gap-2 border-r border-tinta/15 p-6">
                <span className="meta text-[11px] text-gris-oscuro">Promedio</span>
                <span className="font-display text-7xl font-black leading-[0.9]">
                  {votes.sum.toLocaleString("es-AR")}
                </span>
              </div>
              <div className="flex flex-[2_1_280px] flex-col gap-3 border-r border-tinta/15 p-6">
                <span className="meta text-[11px] text-gris-oscuro">
                  Votos · {String(votes.data.length).padStart(2, "0")} de {String(users.length).padStart(2, "0")}
                </span>
                <div className="flex flex-wrap gap-2 font-mono text-base">
                  {votes.data.map((v, i) => (
                    <span
                      key={`${v}-${i}`}
                      className={cn("border border-tinta px-3 py-1.5", v === selectedCard && "bg-neon")}
                    >
                      {v}
                    </span>
                  ))}
                  {votes.data.length === 0 && <span className="meta text-gris-oscuro">Todos pasaron el turno</span>}
                </div>
              </div>
              {isOwner && (
                <form
                  className="flex flex-[2_1_280px] flex-col gap-3 p-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    onSetWeight(weight || votes?.sum);
                    setWeight(null);
                  }}
                >
                  <label htmlFor="peso" className="meta text-[11px] text-gris-oscuro">
                    Peso para {currentIssue ? `#${currentIssue.iid}` : "la issue"}
                  </label>
                  <div className="flex gap-2">
                    <Input
                      id="peso"
                      type="number"
                      value={weight || votes?.sum}
                      onChange={(e) => setWeight(Number(e.target.value))}
                      className="w-[88px] font-mono text-xl"
                    />
                    <Button type="submit" className="h-12 flex-1" disabled={!selectedIssue}>
                      Guardar en GitLab
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Lateral */}
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-6">
          <div className="border border-panel">
            <div className="meta flex justify-between border-b border-panel px-4 py-3.5 text-gris">
              <span>[ Participantes ]</span>
              <span>
                {String(votedCount).padStart(2, "0")} / {String(users.length).padStart(2, "0")} votaron
              </span>
            </div>
            {users.map((participant) => (
              <div key={participant.id} className="flex items-center gap-3 border-b border-panel px-4 py-3 last:border-b-0">
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-xs font-extrabold",
                    participant.voted ? "bg-lima text-tinta" : "bg-panel text-gris",
                  )}
                >
                  {getInitials(participant.username)}
                </span>
                <span className="min-w-0 flex-1 truncate font-display text-[15px] font-extrabold uppercase">
                  {participant.username}
                </span>
                <span className={cn("meta", participant.voted ? "text-neon" : "text-gris")}>
                  {participant.voted ? "● Votó" : "○ Esperando"}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="meta text-gris">[ Controles{isOwner ? " · dueño" : ""} ]</span>
            <Button variant="neon" size="lg" disabled={!isOwner} onClick={onRevealed}>
              {votes ? "Ocultar votos" : "Revelar votos"}
            </Button>
            <Button variant="outline-dark" className="h-12" disabled={!isOwner} onClick={onResetVotes}>
              Nueva ronda
            </Button>
            {isOwner && (
              <Button variant="outline-dark" className="h-12" onClick={() => setShowIterations(true)}>
                Cambiar iteración
              </Button>
            )}
            {!isOwner && <p className="meta m-0 text-gris">Sólo el dueño revela los votos y cambia de ronda.</p>}
          </div>
        </aside>
      </main>

      <ModalGitlabIterations
        isOpen={(!informGitlab || showIterations) && isOwner}
        onClose={() => {
          setShowIterations(false);
          if (informGitlab) return;
          setInformGitlab({
            iteration: {
              id: "",
              iid: 0,
              title: "",
              description: "",
              start_date: "",
              due_date: "",
              state: 0,
              web_url: "",
              group_id: 0,
              created_at: "",
              updated_at: "",
            },
            issues: [],
          });
        }}
        onFinished={onFinishedConnectGitlab}
      />
    </div>
  );
};
