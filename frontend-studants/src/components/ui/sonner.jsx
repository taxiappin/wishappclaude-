import { Toaster as Sonner } from 'sonner';
export const Toaster = (props) => <Sonner position="top-center" toastOptions={{ classNames: { toast: '!rounded-xl !border-border !bg-popover !text-popover-foreground' } }} {...props} />;
