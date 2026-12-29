import { useNavigate } from "react-router-dom";
import { useId, useState } from "react";
import { Button, Field, Sheet } from "@/patio-ui/react";

interface DialogNewUserProps {
  isOpen: boolean;
  onClose: () => void;
  onFinished: (username: string) => void;
}

export const DialogNewUser = ({
  isOpen,
  onClose,
  onFinished,
}: DialogNewUserProps) => {
  const navigate = useNavigate();
  const formId = useId();
  const [userName, setUserName] = useState(
    localStorage.getItem("username") || ""
  );

  const onCloseModal = () => {
    navigate("/");
    onClose();
  };

  return (
    <Sheet
      open={isOpen}
      onClose={onCloseModal}
      title="Tu nombre"
      size="sm"
      footer={
        <Button type="submit" form={formId} variant="primary">
          Guardar nombre
        </Button>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          onFinished(userName);
        }}
      >
        <Field label="Nombre">
          {(field) => (
            <input
              {...field}
              className="pui-input"
              placeholder="Escribí tu nombre"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              required
              data-autofocus
            />
          )}
        </Field>
      </form>
    </Sheet>
  );
};
