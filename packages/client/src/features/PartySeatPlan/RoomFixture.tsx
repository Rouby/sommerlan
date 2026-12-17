import { IconDoorEnter, IconDoorExit } from "@tabler/icons-react";
import { SeatPlanElementType } from "../../gql/graphql";
import classes from "./PartySeatPlan.module.css";

export function RoomFixture({ type }: { type: SeatPlanElementType }) {
  if (type === SeatPlanElementType.Column) {
    return null;
  }

  if (
    type === SeatPlanElementType.Entrance ||
    type === SeatPlanElementType.Exit
  ) {
    const Icon =
      type === SeatPlanElementType.Entrance ? IconDoorEnter : IconDoorExit;
    return <Icon className={classes.fixtureIcon} aria-hidden="true" />;
  }

  return (
    <svg
      className={classes.fixtureIllustration}
      viewBox="0 0 80 44"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {type === SeatPlanElementType.Couch ? (
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect
            x="7"
            y="6"
            width="66"
            height="31"
            rx="8"
            fill="var(--fixture-fill)"
          />
          <path d="M12 17V13a4 4 0 0 1 4-4h48a4 4 0 0 1 4 4v4" />
          <path d="M40 11v16M12 27h56M15 37v3m50-3v3" />
          <rect
            x="4"
            y="17"
            width="11"
            height="16"
            rx="4"
            fill="var(--fixture-fill)"
          />
          <rect
            x="65"
            y="17"
            width="11"
            height="16"
            rx="4"
            fill="var(--fixture-fill)"
          />
        </g>
      ) : type === SeatPlanElementType.Fridge ? (
        <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect
            x="22"
            y="3"
            width="36"
            height="38"
            rx="4"
            fill="var(--fixture-fill)"
          />
          <path d="M22 16h36M29 8v4m0 9v8" strokeLinecap="round" />
          <path d="M43 22v12m-5-9 10 6m0-6-10 6" strokeLinecap="round" />
        </g>
      ) : type === SeatPlanElementType.Door ? (
        <g
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M13 36h54M20 36V7h40v29" />
          <path d="M20 36 49 24V7L20 7Z" fill="var(--fixture-fill)" />
          <path d="M20 36a29 29 0 0 0 29-29" strokeDasharray="3 3" />
          <circle cx="43" cy="21" r="1" fill="currentColor" stroke="none" />
        </g>
      ) : (
        <rect
          x="22"
          y="5"
          width="36"
          height="34"
          rx="4"
          stroke="currentColor"
          strokeWidth="2"
          fill="var(--fixture-fill)"
        />
      )}
    </svg>
  );
}
