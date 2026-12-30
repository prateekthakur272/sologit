import { useEffect, useRef, useState } from "react";
import { Tooltip } from "@/shared/components/Tooltip";
import { IconBtn } from "@/shared/components/buttons";
import { T } from "@/shared/components/text";
import { Platform } from "@/shared/lib/platform";
import { Ic, Ico, type IconData } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./LinkCard.module.css";

export function LinkCard({ label, icon, url }: { label: string; icon: IconData; url: string }) {
  const [copied, setCopied] = useState(false);
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  const copy = () => {
    void Platform.copy(url);
    setCopied(true);
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={cx("col shrink0", styles.card)}>
      <div className={cx("row", styles.heading)}>
        <Ico icon={icon} tint="var(--muted)" size={12} />
        <T text={label.toUpperCase()} color="var(--muted)" size={10.5} weight={600} />
      </div>
      <div className={cx("row", styles.url)}>
        <div className="grow">
          <T text={url} mono size={10.5} />
        </div>
        <Tooltip message={copied ? "Copied" : "Copy link"}>
          <IconBtn icon={copied ? Ic.check : Ic.copy} color={copied ? "var(--ok)" : "var(--muted)"} size={15} onClick={copy} />
        </Tooltip>
        <Tooltip message="Open in browser">
          <IconBtn icon={Ic.open} color="var(--accent)" size={15} onClick={() => void Platform.openUrl(url)} />
        </Tooltip>
      </div>
    </div>
  );
}
