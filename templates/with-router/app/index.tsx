import { useTheme } from '@rootnative/core'
import { Box, Column, Typography, Card } from '@rootnative/material3'
import type { MaterialTheme } from '@rootnative/material3/theme'
import { StyleSheet } from 'react-native'

export default function HomeScreen() {
  const theme = useTheme<MaterialTheme>()

  return (
    <Box
      flex={1}
      align="center"
      justify="center"
      style={{ backgroundColor: theme.colors.surface }}
    >
      <Column gap="lg" style={styles.content}>
        <Column gap="sm">
          <Typography variant="headlineMedium">
            Welcome to Root Native
          </Typography>
          <Typography
            variant="bodyLarge"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            React Native components in your design
          </Typography>
        </Column>

        <Card variant="filled">
          <Column px="lg" py="lg" gap="md">
            <Typography variant="titleMedium">Get Started</Typography>
            <Typography
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Edit app/index.tsx to start building your app.
            </Typography>
          </Column>
        </Card>
      </Column>
    </Box>
  )
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: 16,
  },
})
