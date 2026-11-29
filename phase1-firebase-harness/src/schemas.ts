import { z } from 'zod';

/**
 * Strict scientific instrument extraction schema.
 * Designed to extract visible readings from bench equipment photographs
 * without guessing obscured digits or inferring missing units.
 */
export const MultimeterReadingSchema = z.object({
  instrumentType: z.enum([
    'digital_multimeter',
    'analog_multimeter',
    'benchtop_multimeter',
    'dc_power_supply',
    'oscilloscope',
    'unknown',
  ]),
  visibleReading: z.number().nullable(),
  visibleUnit: z.enum([
    'V',
    'mV',
    'uV',
    'A',
    'mA',
    'uA',
    'Ω',
    'kΩ',
    'MΩ',
    'Hz',
    'kHz',
    'unknown',
  ]).nullable(),
  instrumentSettings: z.string().nullable(),
  readability: z.enum(['clear', 'partially_obscured', 'unreadable']),
  uncertaintyNotes: z.array(z.string()).default([]),
});

export type MultimeterReading = z.infer<typeof MultimeterReadingSchema>;

/**
 * Safe synthetic test contract schema for PREFER_ON_DEVICE fallback tests.
 */
export const SafeSyntheticPayloadSchema = z.object({
  experimentId: z.string(),
  nominalResistanceOhm: z.number().positive(),
  measuredVoltageVolt: z.number().nonnegative(),
  measuredCurrentMilliAmp: z.number().nonnegative(),
  label: z.literal('SYNTHETIC_SAFE_TEST_CASE'),
});

export type SafeSyntheticPayload = z.infer<typeof SafeSyntheticPayloadSchema>;
