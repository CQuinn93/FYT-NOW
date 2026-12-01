// One exercise in a workout. In "log" mode it shows a row per set for weight + reps/seconds;
// in "edit" mode it shows controls for sets, target, order and removal. Swap is always there.
import Ionicons from "@expo/vector-icons/Ionicons";
import React, { useState } from "react";
import { Pressable, View } from "react-native";
import {
  exerciseDetails,
  formatTarget,
  muscleLabel,
  type ExerciseInfo,
} from "@/lib/exercises";
import type { ExercisePlan, SetEntry } from "@/lib/types";
import { ExerciseDetail, ExerciseThumb } from "./ExerciseDetail";
import { Text, TextInput } from "./Text";
import { Badge, C, Card } from "./ui";

const emptySet: SetEntry = { weight: "", value: "", done: false };

export function ExerciseCard({
  e,
  index,
  count,
  editing,
  sets,
  previous,
  unit,
  onSwap,
  onChange,
  onRemove,
  onMove,
  onSet,
  onAddSet,
  onRemoveSet,
}: {
  e: ExercisePlan;
  index: number;
  count: number;
  editing: boolean;
  sets?: SetEntry[]; // omit to hide the logging table (workout builder)
  previous?: { weight: string; value: string }[] | null;
  unit: "kg" | "lb";
  onSwap: () => void;
  onChange: (patch: Partial<ExercisePlan>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onSet?: (i: number, patch: Partial<SetEntry>) => void;
  onAddSet?: () => void;
  onRemoveSet?: (i: number) => void;
}) {
  const valueLabel = e.measure === "time" ? "SECS" : "REPS";
  const rows = sets
    ? Array.from({ length: e.sets }, (_, i) => sets[i] ?? emptySet)
    : [];
  const doneCount = rows.filter((r) => r.done).length;
  const allDone = !!sets && doneCount === e.sets;
  const [details, setDetails] = useState<ExerciseInfo | null>(null);
  const openDetails = () =>
    setDetails(
      exerciseDetails(e) ?? {
        name: e.name,
        muscle: e.muscle,
        equipment: e.equipment,
        measure: e.measure,
        instructions: e.instructions,
        images: e.images,
        source: "fyt",
      },
    );

  return (
    <Card
      style={{ gap: 12, borderColor: allDone ? C.accent + "88" : C.border }}
    >
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <Pressable
          onPress={openDetails}
          accessibilityRole="button"
          accessibilityLabel={`How to do ${e.name}`}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: "row",
            gap: 12,
            opacity: pressed ? 0.8 : 1,
          })}
        >
          <ExerciseThumb images={e.images} size={52} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ color: C.text, fontSize: 17, fontWeight: "600" }}>
              {e.name}
            </Text>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 6,
                alignItems: "center",
              }}
            >
              <Badge text={muscleLabel(e.muscle)} color={C.dim} />
              <Text style={{ color: C.faint, fontSize: 13 }}>
                {formatTarget(e)}
                {e.equipment &&
                !["bodyweight", "body only"].includes(e.equipment)
                  ? ` · ${e.equipment}`
                  : ""}
              </Text>
            </View>
            <Text style={{ color: C.accent, fontSize: 12, fontWeight: "600" }}>
              How to ›
            </Text>
          </View>
        </Pressable>
        {sets && !editing ? (
          <Text
            style={{
              color: allDone ? C.accent : C.faint,
              fontSize: 13,
              fontWeight: "600",
              marginTop: 3,
            }}
          >{`${doneCount}/${e.sets}`}</Text>
        ) : null}
        <IconBtn
          icon="swap-horizontal"
          label={`Swap ${e.name}`}
          onPress={onSwap}
        />
      </View>

      {editing && (
        <View
          style={{
            gap: 10,
            backgroundColor: C.bg,
            borderRadius: 12,
            padding: 12,
          }}
        >
          <Stepper
            label="Sets"
            value={String(e.sets)}
            onMinus={() => onChange({ sets: Math.max(1, e.sets - 1) })}
            onPlus={() => onChange({ sets: Math.min(10, e.sets + 1) })}
          />
          <Stepper
            label={
              e.measure === "time"
                ? "Seconds"
                : e.perSide
                  ? "Reps / side"
                  : "Reps"
            }
            value={String(e.target)}
            onMinus={() =>
              onChange({
                target: Math.max(1, e.target - (e.measure === "time" ? 5 : 1)),
              })
            }
            onPlus={() =>
              onChange({ target: e.target + (e.measure === "time" ? 5 : 1) })
            }
          />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={{ color: C.dim, fontSize: 13, flex: 1 }}>Measure</Text>
            {(["reps", "time"] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() =>
                  onChange({
                    measure: m,
                    target: m === e.measure ? e.target : m === "time" ? 30 : 10,
                  })
                }
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: e.measure === m ? C.accent : C.border,
                  backgroundColor:
                    e.measure === m ? C.accentSoft : "transparent",
                }}
              >
                <Text
                  style={{
                    color: e.measure === m ? C.accent : C.dim,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {m === "reps" ? "Reps" : "Time"}
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => onChange({ perSide: !e.perSide })}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: e.perSide ? C.accent : C.border,
                backgroundColor: e.perSide ? C.accentSoft : "transparent",
              }}
            >
              <Text
                style={{
                  color: e.perSide ? C.accent : C.dim,
                  fontSize: 13,
                  fontWeight: "600",
                }}
              >
                Per side
              </Text>
            </Pressable>
          </View>
          <View
            style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}
          >
            <IconBtn
              icon="arrow-up"
              label="Move up"
              onPress={() => onMove(-1)}
              disabled={index === 0}
            />
            <IconBtn
              icon="arrow-down"
              label="Move down"
              onPress={() => onMove(1)}
              disabled={index === count - 1}
            />
            <IconBtn
              icon="trash-outline"
              label={`Remove ${e.name}`}
              onPress={onRemove}
              danger
            />
          </View>
        </View>
      )}

      {sets && (
        <View style={{ gap: 6 }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 2,
            }}
          >
            <Text style={[hdr, { width: 30 }]}>SET</Text>
            <Text style={[hdr, { flex: 1.1 }]}>PREVIOUS</Text>
            <Text style={[hdr, { flex: 1, textAlign: "center" }]}>
              {unit.toUpperCase()}
            </Text>
            <Text style={[hdr, { flex: 1, textAlign: "center" }]}>
              {valueLabel}
            </Text>
            <View style={{ width: 36 }} />
          </View>
          {rows.map((r, i) => {
            const prev = previous?.[i];
            return (
              <View
                key={i}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingVertical: 4,
                  paddingHorizontal: 2,
                  borderRadius: 10,
                  backgroundColor: r.done ? C.accentSoft : "transparent",
                }}
              >
                <Pressable
                  onLongPress={
                    editing && onRemoveSet ? () => onRemoveSet(i) : undefined
                  }
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    backgroundColor: C.card2,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{ color: C.dim, fontSize: 13, fontWeight: "700" }}
                  >
                    {i + 1}
                  </Text>
                </Pressable>
                <Text
                  style={{ flex: 1.1, color: C.faint, fontSize: 13 }}
                  numberOfLines={1}
                >
                  {prev
                    ? `${prev.weight ? `${prev.weight}${unit} × ` : ""}${prev.value || "—"}`
                    : "—"}
                </Text>
                <SetInput
                  value={r.weight}
                  placeholder={prev?.weight || "—"}
                  onChange={(v) => onSet?.(i, { weight: v })}
                  done={r.done}
                  label={`Set ${i + 1} weight`}
                />
                <SetInput
                  value={r.value}
                  placeholder={String(e.target)}
                  onChange={(v) => onSet?.(i, { value: v })}
                  done={r.done}
                  label={`Set ${i + 1} ${valueLabel.toLowerCase()}`}
                  integer
                />
                <Pressable
                  onPress={() =>
                    onSet?.(
                      i,
                      r.done
                        ? { done: false }
                        : {
                            done: true,
                            value: r.value || String(e.target),
                            weight: r.weight || prev?.weight || "",
                          },
                    )
                  }
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: r.done }}
                  accessibilityLabel={`Set ${i + 1} done`}
                  hitSlop={6}
                  style={{
                    width: 36,
                    height: 34,
                    borderRadius: 9,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: r.done ? C.accent : C.card2,
                  }}
                >
                  <Ionicons
                    name="checkmark"
                    size={18}
                    color={r.done ? C.accentInk : C.faint}
                  />
                </Pressable>
              </View>
            );
          })}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 2,
            }}
          >
            <Pressable
              onPress={onAddSet}
              accessibilityRole="button"
              hitSlop={6}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                paddingVertical: 6,
              }}
            >
              <Ionicons name="add" size={16} color={C.accent} />
              <Text
                style={{ color: C.accent, fontSize: 14, fontWeight: "600" }}
              >
                Add set
              </Text>
            </Pressable>
            {e.sets > 1 && onRemoveSet ? (
              <Pressable
                onPress={() => onRemoveSet(e.sets - 1)}
                accessibilityRole="button"
                hitSlop={6}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingVertical: 6,
                }}
              >
                <Ionicons name="remove" size={16} color={C.dim} />
                <Text style={{ color: C.dim, fontSize: 14, fontWeight: "500" }}>
                  Remove last
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      )}

      <ExerciseDetail info={details} onClose={() => setDetails(null)} />
    </Card>
  );
}

const hdr = {
  color: C.faint,
  fontSize: 11,
  fontWeight: "700" as const,
  letterSpacing: 0.5,
};

function SetInput({
  value,
  placeholder,
  onChange,
  done,
  label,
  integer,
}: {
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  done: boolean;
  label: string;
  integer?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={(t) =>
        onChange(t.replace(integer ? /[^0-9]/g : /[^0-9.]/g, ""))
      }
      placeholder={placeholder}
      placeholderTextColor={C.faint}
      selectionColor={C.accent}
      keyboardType={integer ? "number-pad" : "decimal-pad"}
      maxLength={5}
      selectTextOnFocus
      accessibilityLabel={label}
      style={{
        flex: 1,
        minWidth: 0,
        textAlign: "center",
        color: C.text,
        fontSize: 16,
        fontWeight: "600",
        paddingVertical: 7,
        borderRadius: 9,
        backgroundColor: done ? "transparent" : C.bg,
        borderWidth: 1,
        borderColor: done ? "transparent" : C.border,
      }}
    />
  );
}

function IconBtn({
  icon,
  label,
  onPress,
  disabled,
  danger,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={({ pressed }) => ({
        width: 34,
        height: 34,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: danger ? "#2A1212" : C.card2,
        opacity: disabled ? 0.3 : pressed ? 0.7 : 1,
      })}
    >
      <Ionicons name={icon} size={17} color={danger ? C.bad : C.text} />
    </Pressable>
  );
}

function Stepper({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Text style={{ color: C.dim, fontSize: 13, flex: 1 }}>{label}</Text>
      <IconBtn icon="remove" label={`Decrease ${label}`} onPress={onMinus} />
      <Text
        style={{
          color: C.text,
          fontSize: 16,
          fontWeight: "700",
          minWidth: 30,
          textAlign: "center",
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      <IconBtn icon="add" label={`Increase ${label}`} onPress={onPlus} />
    </View>
  );
}
