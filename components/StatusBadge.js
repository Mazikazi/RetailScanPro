// StatusBadge — Color-coded pill for expiry, stock, and payment status
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, FONT_WEIGHT, BORDER_RADIUS } from '../constants/theme';

const VARIANTS = {
    success: {
        bg: COLORS.successSoft,
        text: COLORS.successDark,
        icon: 'checkmark-circle',
    },
    warning: {
        bg: COLORS.warningSoft,
        text: COLORS.warningDark,
        icon: 'alert-circle',
    },
    danger: {
        bg: COLORS.dangerSoft,
        text: COLORS.dangerDark,
        icon: 'close-circle',
    },
    info: {
        bg: COLORS.primarySoft,
        text: COLORS.primaryDark,
        icon: 'information-circle',
    },
    neutral: {
        bg: COLORS.borderLight,
        text: COLORS.textSecondary,
        icon: 'ellipse',
    },
};

export default function StatusBadge({ label, variant = 'neutral', icon, size = 'sm', showIcon = true }) {
    const v = VARIANTS[variant] || VARIANTS.neutral;
    const isLarge = size === 'lg';

    return (
        <View style={[styles.badge, { backgroundColor: v.bg }, isLarge && styles.badgeLg]}>
            {showIcon && (
                <Ionicons
                    name={icon || v.icon}
                    size={isLarge ? 16 : 12}
                    color={v.text}
                    style={styles.icon}
                />
            )}
            <Text style={[styles.label, { color: v.text }, isLarge && styles.labelLg]}>
                {label}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SPACING.sm,
        paddingVertical: SPACING.xxs,
        borderRadius: BORDER_RADIUS.full,
        alignSelf: 'flex-start',
    },
    badgeLg: {
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.xs,
    },
    icon: {
        marginRight: SPACING.xxs,
    },
    label: {
        fontSize: FONT_SIZE.xs,
        fontWeight: FONT_WEIGHT.semibold,
    },
    labelLg: {
        fontSize: FONT_SIZE.sm,
    },
});
