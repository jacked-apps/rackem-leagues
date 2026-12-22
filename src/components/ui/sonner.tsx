import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      // Ed 2026-12-22: messages were too quick to read. Normal ones stay
      // 10 seconds (errors stay until closed, see src/lib/toast.ts), and
      // several show as a full list instead of stacked on top of each other.
      duration={10000}
      expand
      visibleToasts={6}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
          "--success-bg": "hsl(142.1 76.2% 36.3%)",
          "--success-text": "hsl(0 0% 100%)",
          "--success-border": "hsl(142.1 76.2% 36.3%)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
