import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback, useMemo } from "react";
import { api, socket } from "../../services/api";
import JSConfetti from "js-confetti";
import type { User } from "@/types/user.type";
import { useAuth } from "@/context/auth-context";
import { ModalGitlabIterations } from "./modal-gitlab-iterations";
import type {
  Gitlab,
  GitlabIssues,
  GitlabIteration,
} from "@/types/gitlab.type";
import { AppShell } from "@/components/shell/app-shell";
import { RoomSkeleton } from "@/components/shell/full-screen";
import { RoomHeader } from "@/components/room-header";
import { RoomError } from "@/components/room-error";
import { Badge, SkeletonRows, toast } from "@/patio-ui/react";
import { CurrentIssue } from "./components/current-issue";
import { EstimateCards } from "./components/estimate-cards";
import { IssueList } from "./components/issue-list";
import { VoteResults, type Votes } from "./components/vote-results";
import { VotingPanel } from "./components/voting-panel";
const jsConfetti = new JSConfetti();

export const RoomPage = () => {
  const { roomId } = useParams<{ roomId: string; roomName: string }>();
  const navigate = useNavigate();
  const [users, setUsers] = useState<Array<User>>([]);
  const [informGitlab, setInformGitlab] = useState<Gitlab | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>("");
  const [selectedIssue, setSelectedIssue] = useState<number | null>(null);
  const [votes, setVotes] = useState<Votes | undefined>();
  const [ownerId, setOwnerId] = useState();
  const [roomName, setRoomName] = useState();
  const [showIterations, setShowIterations] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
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
        toast("No encontramos esa sala. Revisá el ID y probá de nuevo.", { tone: "danger" });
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
        const res = await api.joinRoom(roomId, username!, userId!);
        if (!res.id) {
          navigate("/");
          return;
        }
        window.location.reload();
        return;
      }
      if (findUser && findUser.vote) {
        setSelectedCard(findUser.vote);
      }
      setSelectedIssue(response.selectedIssueIid);
      setRoomName(response.name);
      setOwnerId(response.ownerId);
      setStatus("ready");
    };
    getRoom().catch((error) => {
      console.error("Error al cargar la sala:", error);
      setStatus("error");
    });
    socket.emit("joinRoom", { roomId });
  }, [roomId, username, navigate, userId, attempt]);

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
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        jsConfetti.addConfetti({ confettiColors: ["#9fe870", "#163300", "#c5f2a5", "#ffd23f", "#43811a"] });
      }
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
        toast("Lista de issues actualizada", { tone: "ok" });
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
      socket.off("updateInformGitlab");
      socket.off("updateSelectedIssue");
      socket.off("roomRemoved");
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
        return false;
      }

      const project_id = informGitlab?.issues.find(
        (issue) => issue.iid === selectedIssue
      )?.project_id;

      try {
        const res = await api.updateWeight(
          user.accessToken,
          project_id!,
          selectedIssue,
          value
        );
        if (!res) return false;
      } catch {
        toast("GitLab no guardó el peso. Revisá tus permisos y probá de nuevo.", { tone: "danger" });
        return false;
      }

      socket.emit("setWeight", {
        roomId,
        issueIid: selectedIssue,
        weight: value,
      });
      onResetVotes();
      return true;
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

  const pendingIssues = useMemo(
    () => informGitlab?.issues?.filter((issue) => !issue.weight) ?? [],
    [informGitlab?.issues]
  );
  const currentIssue = useMemo(
    () => informGitlab?.issues?.find((issue) => issue.iid === selectedIssue),
    [informGitlab?.issues, selectedIssue]
  );

  if (status === "error") {
    return (
      <AppShell active="poker">
        <RoomError
          title="No pudimos cargar la sala"
          onRetry={() => {
            setStatus("loading");
            setAttempt((n) => n + 1);
          }}
        >
          Revisá tu conexión y probá de nuevo.
        </RoomError>
      </AppShell>
    );
  }

  if (status === "loading") {
    return (
      <AppShell active="poker">
        <RoomSkeleton>
          <div className="tm-room" aria-hidden="true">
            <span className="pui-skel h-36 rounded-pui-lg" />
            <SkeletonRows />
          </div>
        </RoomSkeleton>
      </AppShell>
    );
  }

  return (
    <AppShell active="poker">
      <RoomHeader
        title={roomName || "Planning Poker"}
        roomId={roomId ?? ""}
        isOwner={isOwner}
        onCloseRoom={() => socket.emit("closeRoom", { roomId })}
      >
        {informGitlab?.iteration.iid ? <Badge>Iteración #{informGitlab.iteration.iid}</Badge> : null}
      </RoomHeader>

      <div className="tm-room">
        <div className="pui-stack [--pui-gap:2rem]">
          <CurrentIssue issue={currentIssue} isOwner={isOwner} />
          {votes ? (
            <VoteResults
              votes={votes}
              people={users.length}
              mine={selectedCard}
              isOwner={isOwner}
              issueIid={currentIssue?.iid}
              onSave={onSetWeight}
            />
          ) : (
            <EstimateCards selected={selectedCard} onSelect={onSelectedCard} />
          )}
        </div>
        <VotingPanel
          users={users}
          isOwner={isOwner}
          revealed={Boolean(votes)}
          onReveal={onRevealed}
          onReset={onResetVotes}
        />
        <IssueList
          issues={pendingIssues}
          selected={selectedIssue}
          isOwner={isOwner}
          hasIteration={Boolean(informGitlab?.iteration.iid)}
          onSelect={handleSelectedIssue}
          onChangeIteration={() => setShowIterations(true)}
        />
      </div>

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
    </AppShell>
  );
};
