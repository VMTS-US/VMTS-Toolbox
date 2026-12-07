-- Migration: Add icon column to categories table
-- Run this in Supabase Dashboard → SQL Editor

ALTER TABLE public.categories 
ADD COLUMN IF NOT EXISTS icon TEXT DEFAULT 'BookOpen';
