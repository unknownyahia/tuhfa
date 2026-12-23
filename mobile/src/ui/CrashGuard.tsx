import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { useCopy } from '../i18n/copy';
import { reportCrash } from '../services/crashService';
import { Button } from './Button';
import { ShutShell } from './Mark';
import { Centre } from './States';
import { useTheme } from './theme';

function CrashPage({ onRetry }: { onRetry: () => void }) {
  const c = useCopy();
  const theme = useTheme();
  return (
    <ScrollView style={{ backgroundColor: theme.ground }} contentContainerStyle={styles.page}>
      <Centre picture={<ShutShell />} title={c('crash.title')} body={c('crash.body')}>
        <Button label={c('common.tryAgain')} onPress={onRetry} />
      </Centre>
    </ScrollView>
  );
}

/** A mistake in one screen leaves the rest of the app standing, with a way to go on. */
export class CrashGuard extends React.Component<React.PropsWithChildren, { hasCrashed: boolean }> {
  state = { hasCrashed: false };

  static getDerivedStateFromError() {
    return { hasCrashed: true };
  }

  componentDidCatch(error: unknown) {
    reportCrash(error);
  }

  render() {
    return this.state.hasCrashed ? <CrashPage onRetry={() => this.setState({ hasCrashed: false })} /> : this.props.children;
  }
}

const styles = StyleSheet.create({ page: { flexGrow: 1 } });
