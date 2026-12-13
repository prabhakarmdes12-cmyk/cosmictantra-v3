/**
 * useHaptic Hook - Encapsulates WebAudio & Navigator Haptics securely.
 * Automatically respects `prefers-reduced-motion` logic.
 */
export declare const useHaptic: () => {
    playPremiumTick: () => void;
};
