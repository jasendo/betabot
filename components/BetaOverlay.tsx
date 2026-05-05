import { useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Text as SvgText } from 'react-native-svg';
import type { BetaResult, Hold, BodyPart } from '../lib/analyzeWall';

const BODY_PART_COLOR: Record<BodyPart, string> = {
  'left hand': '#ef4444',
  'right hand': '#f97316',
  'left foot': '#3b82f6',
  'right foot': '#06b6d4',
  match: '#a855f7',
};

const BODY_PART_SHORT: Record<BodyPart, string> = {
  'left hand': 'LH',
  'right hand': 'RH',
  'left foot': 'LF',
  'right foot': 'RF',
  match: 'M',
};

type Props = {
  imageUri: string;
  result: BetaResult;
  onReset: () => void;
};

export default function BetaOverlay({ imageUri, result, onReset }: Props) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [activeMove, setActiveMove] = useState<number | null>(null);

  function onLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: width, h: height });
  }

  const holdById = new Map<string, Hold>();
  result.holds.forEach((h) => holdById.set(h.id, h));

  const visibleMoves = activeMove == null
    ? result.moves
    : result.moves.filter((m) => m.number <= activeMove);

  return (
    <View style={styles.root}>
      <View style={styles.imageWrap} onLayout={onLayout}>
        <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        {size && (
          <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
            {/* sequence lines connecting moves */}
            {visibleMoves.map((m, i) => {
              if (i === 0) return null;
              const prev = visibleMoves[i - 1];
              const a = holdById.get(prev.holdId);
              const b = holdById.get(m.holdId);
              if (!a || !b) return null;
              return (
                <Line
                  key={`l${m.number}`}
                  x1={a.x * size.w}
                  y1={a.y * size.h}
                  x2={b.x * size.w}
                  y2={b.y * size.h}
                  stroke="rgba(255,255,255,0.55)"
                  strokeWidth={2}
                  strokeDasharray="6 6"
                />
              );
            })}
            {visibleMoves.map((m) => {
              const h = holdById.get(m.holdId);
              if (!h) return null;
              const cx = h.x * size.w;
              const cy = h.y * size.h;
              const color = BODY_PART_COLOR[m.bodyPart] ?? '#fff';
              const isActive = activeMove === m.number;
              const r = isActive ? 24 : 18;
              return (
                <G key={`m${m.number}`}>
                  <Circle cx={cx} cy={cy} r={r + 2} fill="rgba(0,0,0,0.5)" />
                  <Circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={color}
                    stroke="#fff"
                    strokeWidth={isActive ? 3 : 2}
                  />
                  <SvgText
                    x={cx}
                    y={cy + 5}
                    fontSize={14}
                    fontWeight="bold"
                    fill="#fff"
                    textAnchor="middle"
                  >
                    {m.number}
                  </SvgText>
                </G>
              );
            })}
          </Svg>
        )}
      </View>

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.summary} numberOfLines={3}>
            {result.summary}
          </Text>
          {!!result.grade && <Text style={styles.grade}>Grade · {result.grade}</Text>}
        </View>
        <Pressable style={styles.resetBtn} onPress={onReset}>
          <Text style={styles.resetText}>New</Text>
        </Pressable>
      </View>

      <View style={styles.legendRow}>
        {(Object.keys(BODY_PART_COLOR) as BodyPart[]).map((bp) => (
          <View key={bp} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: BODY_PART_COLOR[bp] }]} />
            <Text style={styles.legendText}>{bp}</Text>
          </View>
        ))}
      </View>

      <ScrollView style={styles.moveList} contentContainerStyle={{ paddingBottom: 40 }}>
        <Pressable
          style={[styles.moveRow, activeMove == null && styles.moveRowActive]}
          onPress={() => setActiveMove(null)}
        >
          <Text style={styles.moveAll}>Show all moves</Text>
        </Pressable>
        {result.moves.map((m) => {
          const isActive = activeMove === m.number;
          const color = BODY_PART_COLOR[m.bodyPart] ?? '#fff';
          return (
            <Pressable
              key={m.number}
              onPress={() => setActiveMove(isActive ? null : m.number)}
              style={[styles.moveRow, isActive && styles.moveRowActive]}
            >
              <View style={[styles.moveBadge, { backgroundColor: color }]}>
                <Text style={styles.moveBadgeText}>{m.number}</Text>
              </View>
              <View style={styles.moveBody}>
                <Text style={styles.moveTitle}>
                  {BODY_PART_SHORT[m.bodyPart]} → {m.holdId}
                </Text>
                <Text style={styles.moveNote}>{m.note}</Text>
              </View>
            </Pressable>
          );
        })}
        {result.moves.length === 0 && (
          <Text style={styles.empty}>
            No moves were generated. Try a clearer photo or a different hold color.
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0b0b0d' },
  imageWrap: { width: '100%', aspectRatio: 3 / 4, backgroundColor: '#000' },
  headerRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  summary: { color: '#e7e9ee', fontSize: 14, lineHeight: 20 },
  grade: { color: '#22c55e', marginTop: 4, fontSize: 12, fontWeight: '700' },
  resetBtn: { backgroundColor: '#22242b', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10 },
  resetText: { color: '#fff', fontWeight: '600' },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { color: '#9aa0a6', fontSize: 12 },
  moveList: { flex: 1, paddingHorizontal: 16, marginTop: 4 },
  moveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#15161a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  moveRowActive: { borderWidth: 1, borderColor: '#3b82f6' },
  moveBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveBadgeText: { color: '#fff', fontWeight: '800' },
  moveBody: { flex: 1 },
  moveTitle: { color: '#fff', fontWeight: '700', fontSize: 14 },
  moveNote: { color: '#9aa0a6', fontSize: 13, marginTop: 2 },
  moveAll: { color: '#9aa0a6', fontWeight: '600', textAlign: 'center', flex: 1 },
  empty: { color: '#9aa0a6', textAlign: 'center', marginTop: 20 },
});
