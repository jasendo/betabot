import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useCameraPermissions, CameraView } from 'expo-camera';
import { useRef } from 'react';

const HOLD_COLORS = [
  { name: 'red', hex: '#e5484d' },
  { name: 'orange', hex: '#f1832a' },
  { name: 'yellow', hex: '#f5d524' },
  { name: 'green', hex: '#46a758' },
  { name: 'blue', hex: '#3b82f6' },
  { name: 'purple', hex: '#8e4ec6' },
  { name: 'pink', hex: '#e93d82' },
  { name: 'black', hex: '#1a1a1a' },
  { name: 'white', hex: '#f4f4f4' },
];

type Props = {
  onAnalyze: (args: { imageUri: string; holdColor: string; grade?: string }) => void;
  busy: boolean;
};

export default function CaptureScreen({ onAnalyze, busy }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [holdColor, setHoldColor] = useState<string>('red');
  const [grade, setGrade] = useState<string>('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);

  async function pickFromGallery() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Photo library access is required.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9,
    });
    if (!result.canceled && result.assets[0]) setImageUri(result.assets[0].uri);
  }

  async function openCamera() {
    if (!camPerm?.granted) {
      const r = await requestCamPerm();
      if (!r.granted) {
        Alert.alert('Permission needed', 'Camera access is required.');
        return;
      }
    }
    setCameraOpen(true);
  }

  async function snap() {
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
    if (photo?.uri) {
      setImageUri(photo.uri);
      setCameraOpen(false);
    }
  }

  if (cameraOpen) {
    return (
      <View style={styles.cameraWrap}>
        <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
        <View style={styles.cameraControls}>
          <Pressable style={styles.cancelBtn} onPress={() => setCameraOpen(false)}>
            <Text style={styles.btnText}>Cancel</Text>
          </Pressable>
          <Pressable style={styles.shutter} onPress={snap}>
            <View style={styles.shutterInner} />
          </Pressable>
          <View style={{ width: 80 }} />
        </View>
      </View>
    );
  }

  const canAnalyze = !!imageUri && !!holdColor && !busy;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.title}>BetaBot</Text>
      <Text style={styles.subtitle}>Photograph a problem. Get the beta.</Text>

      <View style={styles.previewWrap}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="cover" />
        ) : (
          <View style={[styles.preview, styles.previewEmpty]}>
            <Text style={styles.previewEmptyText}>No photo yet</Text>
          </View>
        )}
      </View>

      <View style={styles.row}>
        <Pressable style={[styles.actionBtn, styles.primary]} onPress={openCamera} disabled={busy}>
          <Text style={styles.btnText}>Take photo</Text>
        </Pressable>
        <Pressable style={[styles.actionBtn, styles.secondary]} onPress={pickFromGallery} disabled={busy}>
          <Text style={styles.btnText}>Upload</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Hold color</Text>
      <View style={styles.colorRow}>
        {HOLD_COLORS.map((c) => {
          const selected = c.name === holdColor;
          return (
            <Pressable
              key={c.name}
              onPress={() => setHoldColor(c.name)}
              style={[
                styles.swatch,
                { backgroundColor: c.hex },
                selected && styles.swatchSelected,
              ]}
            >
              {selected && <Text style={styles.check}>✓</Text>}
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Grade (optional)</Text>
      <TextInput
        value={grade}
        onChangeText={setGrade}
        placeholder="V4, 5.11a, 6c+…"
        placeholderTextColor="#666"
        style={styles.input}
        autoCapitalize="none"
      />

      <Pressable
        style={[styles.analyzeBtn, !canAnalyze && styles.analyzeBtnDisabled]}
        onPress={() => imageUri && onAnalyze({ imageUri, holdColor, grade: grade.trim() || undefined })}
        disabled={!canAnalyze}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.analyzeBtnText}>Get the beta</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0b0b0d' },
  container: { padding: 20, paddingBottom: 60 },
  title: { color: '#fff', fontSize: 32, fontWeight: '700', marginTop: 28 },
  subtitle: { color: '#9aa0a6', fontSize: 14, marginBottom: 20 },
  previewWrap: { aspectRatio: 3 / 4, borderRadius: 16, overflow: 'hidden', backgroundColor: '#15161a' },
  preview: { width: '100%', height: '100%' },
  previewEmpty: { alignItems: 'center', justifyContent: 'center' },
  previewEmptyText: { color: '#5a5e66' },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
  actionBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  primary: { backgroundColor: '#3b82f6' },
  secondary: { backgroundColor: '#22242b' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  label: { color: '#cfd2d8', fontSize: 13, marginTop: 24, marginBottom: 10, fontWeight: '600' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchSelected: { borderColor: '#fff' },
  check: { color: '#fff', fontWeight: '800', textShadowColor: '#000', textShadowRadius: 4 },
  input: {
    backgroundColor: '#15161a',
    color: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    fontSize: 15,
  },
  analyzeBtn: {
    backgroundColor: '#22c55e',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 28,
  },
  analyzeBtnDisabled: { backgroundColor: '#1f3a26', opacity: 0.7 },
  analyzeBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cameraWrap: { flex: 1, backgroundColor: '#000' },
  cameraControls: {
    position: 'absolute',
    bottom: 36,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
  },
  shutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
});
