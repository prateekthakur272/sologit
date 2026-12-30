import { T } from "@/shared/components/text";
import { Ic, Ico } from "@/shared/theme/icons";
import { cx } from "@/shared/lib/css";
import styles from "./CommitError.module.css";

/** Why the last commit attempt failed. */
export function CommitError({ message }: { message: string }) {
  return (
    <div className={cx("row", styles.banner)}>
      <Ico icon={Ic.error} tint="var(--err)" size={14} />
      <div className="grow">
        <T text={message} color="var(--err)" size={11.5} maxLines={2} ellipsis />
      </div>
    </div>
  );
}
