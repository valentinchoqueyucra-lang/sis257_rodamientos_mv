import { ValueTransformer } from 'typeorm';

/** PostgreSQL devuelve NUMERIC como string; se convierte a number. */
export const decimalTransformer: ValueTransformer = {
  to: (value?: number | null) => value,
  from: (value?: string | null) =>
    value === null || value === undefined ? value : Number.parseFloat(value),
};

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/** Condición SQL: fecha (timestamptz) convertida a la hora de Bolivia. */
export const fechaLocal = (columna: string): string =>
  `DATE(${columna} AT TIME ZONE 'America/La_Paz')`;
