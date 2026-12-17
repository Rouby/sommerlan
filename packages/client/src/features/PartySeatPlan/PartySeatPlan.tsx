import { Box, Button, Card, Group, Text, Title, Tooltip } from "@mantine/core";
import {
  IconDoorEnter,
  IconDoorExit,
  IconSnowflake,
  IconArmchair,
  IconDoor,
  IconCheck,
  IconDeviceDesktop,
  IconHandFinger,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { useAtomValue } from "jotai";
import { useMutation, useQuery } from "urql";
import { UserAvatar } from "../../components";
import { graphql } from "../../gql";
import { userAtom } from "../../state";
import classes from "./PartySeatPlan.module.css";

const SEAT_SIZE = 80;
const SEAT_GAP = 8;

export function PartySeatPlan() {
  const user = useAtomValue(userAtom)!;

  const [{ data, fetching }] = useQuery({
    query: graphql(`
      query partySeatPlan {
        nextParty {
          id
          tentative
          registrationDeadline
          seatPlan {
            width
            height
            elements {
              id
              type
              x
              y
              width
              height
              label
            }
          }
          attendings {
            id
            seatNumber
            withPc
            dates
            user {
              id
              displayName
              avatar
            }
          }
        }
      }
    `),
  });

  const [{ fetching: saving, error: saveError }, updateAttending] = useMutation(
    graphql(`
      mutation setSeatPreference($partyId: ID!, $input: UpdateAttendingInput!) {
        updateAttending(partyId: $partyId, input: $input) {
          id
          seatNumber
        }
      }
    `),
  );

  if (fetching || !data?.nextParty) return null;

  const { nextParty } = data;

  if (nextParty.tentative) return null;

  const myAttending = nextParty.attendings.find(
    (attending) => attending.user.id === user.id,
  );

  if (!myAttending || myAttending.dates.length === 0) return null;

  const registrationOpen = nextParty.registrationDeadline
    ? !dayjs().startOf("day").isAfter(nextParty.registrationDeadline)
    : true;

  const { seatPlan } = nextParty;

  const attendingBySeat = new Map(
    nextParty.attendings
      .filter((a) => a.seatNumber)
      .map((a) => [a.seatNumber!, a]),
  );

  const myCurrentSeat = myAttending.seatNumber || null;
  const hasPc = myAttending.withPc === true;

  function handleSeatClick(seatId: string) {
    if (!registrationOpen || saving || !hasPc) return;
    updateAttending({ partyId: nextParty.id, input: { seatNumber: seatId } });
  }

  const seats = seatPlan.elements.filter((element) => element.type === "TABLE");
  const freeSeats = seats.filter(
    (seat) => !attendingBySeat.has(seat.id),
  ).length;
  const mySeatLabel =
    seats.find((seat) => seat.id === myCurrentSeat)?.label || myCurrentSeat;

  const gridWidth =
    seatPlan.width * SEAT_SIZE + (seatPlan.width - 1) * SEAT_GAP;
  const gridHeight =
    seatPlan.height * SEAT_SIZE + (seatPlan.height - 1) * SEAT_GAP;

  return (
    <Card withBorder mt="md" p={{ base: "md", sm: "xl" }} radius="md">
      <Group justify="space-between" align="flex-start" mb="md">
        <Box>
          <Text size="xs" fw={700} tt="uppercase" c="blue" mb={4}>
            Dein Platz beim LAN
          </Text>
          <Title order={4}>Sitzplan</Title>
          <Text size="sm" c="dimmed" mt={4}>
            {hasPc
              ? registrationOpen
                ? "Wähle einen freien Platz im Raum. Du kannst deinen Platz während der Anmeldung wechseln."
                : "Die Anmeldung ist geschlossen. Der Sitzplan kann nicht mehr geändert werden."
              : "Nur Teilnehmer mit einem PC können einen Sitzplatz reservieren. Ändere dafür deine Angabe bei der Anmeldung."}
          </Text>
        </Box>
        <Box className={classes.availability}>
          <IconDeviceDesktop size={17} aria-hidden="true" />
          <Text size="sm" fw={600}>
            {freeSeats} von {seats.length} frei
          </Text>
        </Box>
      </Group>

      <Group className={classes.summary} justify="space-between" mb="md">
        <Group gap="sm" wrap="nowrap">
          <Box className={classes.summaryIcon}>
            <IconCheck size={18} aria-hidden="true" />
          </Box>
          <Box aria-live="polite">
            <Text size="xs" c="dimmed">
              Dein Wunschplatz
            </Text>
            <Text fw={700}>
              {saving
                ? "Wird gespeichert …"
                : mySeatLabel
                  ? `Platz ${mySeatLabel}`
                  : "Noch nicht ausgewählt"}
            </Text>
          </Box>
        </Group>
        {myCurrentSeat && registrationOpen && hasPc && (
          <Button
            variant="subtle"
            color="gray"
            size="xs"
            disabled={saving}
            onClick={() => handleSeatClick("")}
          >
            Platz freigeben
          </Button>
        )}
      </Group>
      {saveError && (
        <Text role="alert" c="red" size="sm" mb="md">
          Dein Platz konnte nicht gespeichert werden. Bitte versuche es erneut.
        </Text>
      )}
      <Group gap="md" mb="sm" className={classes.legend}>
        <Group gap={6}>
          <Box className={`${classes.legendSwatch} ${classes.legendFree}`} />
          <Text size="xs">Frei</Text>
        </Group>
        <Group gap={6}>
          <Box className={`${classes.legendSwatch} ${classes.legendTaken}`} />
          <Text size="xs">Belegt</Text>
        </Group>
        <Group gap={6}>
          <Box className={`${classes.legendSwatch} ${classes.legendMine}`} />
          <Text size="xs">Dein Platz</Text>
        </Group>
      </Group>

      <Box
        className={classes.mapViewport}
        tabIndex={0}
        role="region"
        aria-label="Sitzplan – horizontal scrollbar"
      >
        <Text className={classes.scrollHint} size="xs" c="dimmed">
          <IconHandFinger size={14} aria-hidden="true" /> Zum Erkunden seitlich
          scrollen
        </Text>
        <Box
          className={classes.map}
          style={{
            position: "relative",
            width: gridWidth,
            height: gridHeight,
          }}
        >
          {seatPlan.elements.map((element) => {
            const left = element.x * (SEAT_SIZE + SEAT_GAP);
            const top = element.y * (SEAT_SIZE + SEAT_GAP);
            const width = element.width * (SEAT_SIZE + SEAT_GAP) - SEAT_GAP;
            const height = element.height * (SEAT_SIZE + SEAT_GAP) - SEAT_GAP;

            if (element.type === "TABLE") {
              const occupant = attendingBySeat.get(element.id);
              const isMySeat = myCurrentSeat === element.id;
              const isTaken = !!occupant && occupant.user.id !== user.id;
              const canSelect =
                !isTaken && !isMySeat && registrationOpen && hasPc && !saving;
              const seatLabel = element.label || element.id;
              const stateLabel = isMySeat
                ? "dein Platz"
                : occupant
                  ? `belegt von ${occupant.user.displayName}`
                  : "frei";

              return (
                <Box
                  key={element.id}
                  component="button"
                  type="button"
                  className={`${classes.seat} ${isMySeat ? classes.seatMine : isTaken ? classes.seatTaken : classes.seatFree}`}
                  aria-label={`Platz ${seatLabel}, ${stateLabel}`}
                  aria-pressed={isMySeat}
                  aria-disabled={!canSelect}
                  onClick={() => canSelect && handleSeatClick(element.id)}
                  style={{ left, top, width, height }}
                >
                  <Text size="xs" fw={700} lh={1}>
                    {seatLabel}
                  </Text>
                  {occupant ? (
                    <UserAvatar user={occupant.user} size={28} />
                  ) : (
                    <Box className={classes.emptySeat}>
                      <IconDeviceDesktop size={17} aria-hidden="true" />
                    </Box>
                  )}
                  <Text className={classes.seatCaption} size="xs">
                    {isMySeat
                      ? "Dein Platz"
                      : occupant
                        ? occupant.user.displayName
                        : "Frei"}
                  </Text>
                </Box>
              );
            }

            let icon = null;

            switch (element.type) {
              case "FRIDGE":
                icon = <IconSnowflake size={18} />;
                break;
              case "ENTRANCE":
                icon = <IconDoorEnter size={18} />;
                break;
              case "EXIT":
                icon = <IconDoorExit size={18} />;
                break;
              case "COUCH":
                icon = <IconArmchair size={18} />;
                break;
              case "DOOR":
                icon = <IconDoor size={18} />;
                break;
              default:
                break;
            }

            return (
              <Tooltip
                key={element.id}
                label={element.label || element.type}
                withArrow
              >
                <Box
                  className={`${classes.roomElement} ${element.type === "COLUMN" ? classes.column : ""}`}
                  style={{
                    position: "absolute",
                    left,
                    top,
                    width,
                    height,
                  }}
                >
                  {icon}
                  {element.label && element.type !== "COLUMN" && (
                    <Text
                      size="xs"
                      fw="bold"
                      style={{
                        textAlign: "center",
                        lineHeight: 1.1,
                        marginTop: icon ? 2 : 0,
                        fontSize: "11px",
                      }}
                    >
                      {element.label}
                    </Text>
                  )}
                </Box>
              </Tooltip>
            );
          })}
        </Box>
      </Box>
    </Card>
  );
}
