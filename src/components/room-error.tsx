import { Link } from "react-router-dom";
import { CircleAlert } from "lucide-react";
import { btn, Button, Empty } from "@/patio-ui/react";

type RoomErrorProps = { title: string; children: string; onRetry?: () => void };

export const RoomError = ({ title, children, onRetry }: RoomErrorProps) => (
  <Empty
    error
    icon={<CircleAlert />}
    title={title}
    actions={
      <>
        {onRetry && (
          <Button variant="primary" onClick={onRetry}>
            Reintentar
          </Button>
        )}
        <Link to="/dashboard" className={btn(onRetry ? "outline" : "primary")}>
          Volver al inicio
        </Link>
      </>
    }
  >
    {children}
  </Empty>
);
