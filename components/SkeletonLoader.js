// SkeletonLoader — Shimmer placeholder for loading states
import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING } from '../constants/theme';

function SkeletonBlock({ width = '100%', height = 16, borderRadius = BORDER_RADIUS.sm, style }) {
    const shimmer = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(shimmer, {
                    toValue: 1,
                    duration: 1000,
                    useNativeDriver: true,
                }),
                Animated.timing(shimmer, {
                    toValue: 0,
                    duration: 1000,
                    useNativeDriver: true,
                }),
            ])
        );
        animation.start();
        return () => animation.stop();
    }, []);

    const opacity = shimmer.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 0.7],
    });

    return (
        <Animated.View
            style={[
                {
                    width,
                    height,
                    borderRadius,
                    backgroundColor: COLORS.border,
                    opacity,
                },
                style,
            ]}
        />
    );
}

// Pre-built skeleton layouts
export function CardSkeleton() {
    return (
        <View style={styles.card}>
            <View style={styles.cardRow}>
                <SkeletonBlock width={40} height={40} borderRadius={BORDER_RADIUS.md} />
                <View style={styles.cardContent}>
                    <SkeletonBlock width="60%" height={14} />
                    <SkeletonBlock width="40%" height={12} style={{ marginTop: SPACING.xs }} />
                </View>
            </View>
            <SkeletonBlock width="100%" height={10} style={{ marginTop: SPACING.md }} />
        </View>
    );
}

export function ListSkeleton({ count = 4 }) {
    return (
        <View style={styles.list}>
            {Array.from({ length: count }).map((_, i) => (
                <CardSkeleton key={i} />
            ))}
        </View>
    );
}

export function StatSkeleton() {
    return (
        <View style={styles.stat}>
            <SkeletonBlock width={60} height={28} />
            <SkeletonBlock width={40} height={10} style={{ marginTop: SPACING.xs }} />
        </View>
    );
}

export { SkeletonBlock };

const styles = StyleSheet.create({
    card: {
        backgroundColor: COLORS.surface,
        borderRadius: BORDER_RADIUS.md,
        padding: SPACING.lg,
        marginBottom: SPACING.md,
    },
    cardRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardContent: {
        flex: 1,
        marginLeft: SPACING.md,
    },
    list: {
        padding: SPACING.lg,
    },
    stat: {
        alignItems: 'center',
        padding: SPACING.lg,
    },
});
