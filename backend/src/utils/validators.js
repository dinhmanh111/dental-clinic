import { z } from 'zod'

export const idSchema = z.coerce.number().int().positive()

export const nullableString = z.string().trim().min(1).nullable().optional()

export const requiredString = (message) => z.string().trim().min(1, message)

export const phoneSchema = z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20)

export const emailSchema = z.string().trim().email('Email không hợp lệ')

export const dateSchema = z.coerce.date()

export const decimalSchema = z.coerce.number().nonnegative()
