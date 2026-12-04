import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AlertDialog, Button } from "@heroui/react";

export interface ConfirmOptions {
  title: ReactNode;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const resolver = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    resolver.current?.(false);
    setOptions(opts);
    setIsOpen(true);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setIsOpen(false);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog>
        <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && settle(false)}>
          <AlertDialog.Container>
            <AlertDialog.Dialog>
              <AlertDialog.Header>
                <AlertDialog.Icon status={options?.danger ? "danger" : "accent"} />
                <AlertDialog.Heading>{options?.title}</AlertDialog.Heading>
              </AlertDialog.Header>
              <AlertDialog.Body>{options?.message}</AlertDialog.Body>
              <AlertDialog.Footer>
                <Button variant="secondary" onPress={() => settle(false)}>
                  {options?.cancelLabel ?? "Cancel"}
                </Button>
                <Button variant={options?.danger ? "danger" : "primary"} onPress={() => settle(true)}>
                  {options?.confirmLabel ?? "Confirm"}
                </Button>
              </AlertDialog.Footer>
            </AlertDialog.Dialog>
          </AlertDialog.Container>
        </AlertDialog.Backdrop>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error("useConfirm must be used within a ConfirmProvider");
  return confirm;
}
