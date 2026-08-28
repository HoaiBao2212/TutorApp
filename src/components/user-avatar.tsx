import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

type UserAvatarProps = {
  backgroundColor: string;
  borderRadius: number;
  fontSize: number;
  name?: string | null;
  size: number;
  textColor: string;
  uri?: string | null;
};

export function UserAvatar({
  backgroundColor,
  borderRadius,
  fontSize,
  name,
  size,
  textColor,
  uri,
}: UserAvatarProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const shouldShowImage = Boolean(uri) && failedUri !== uri;
  const initial = name?.trim().charAt(0).toUpperCase() || 'U';

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius, backgroundColor },
      ]}>
      {shouldShowImage ? (
        <Image
          accessibilityLabel={`Ảnh đại diện của ${name || 'người dùng'}`}
          contentFit="cover"
          onError={() => {
            if (uri) setFailedUri(uri);
          }}
          source={{ uri: uri ?? '' }}
          style={styles.image}
          transition={150}
        />
      ) : (
        <Text style={[styles.initial, { color: textColor, fontSize }]}>{initial}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  initial: { fontWeight: '900' },
});
