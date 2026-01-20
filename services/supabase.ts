
import { createClient } from '@supabase/supabase-js';
import { Ranking } from '../types';

const SUPABASE_URL = 'https://knwoonmpsadzwbulfwkf.supabase.co';
const SUPABASE_KEY = 'sb_publishable_o0fCIc9VnA6CAA4QE-vV1w_E3jAOmum'; // 제공된 키 사용

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

export const getBestRanking = async (): Promise<Ranking | null> => {
  const { data, error } = await supabase
    .from('game_rankings')
    .select('*')
    .order('attempts', { ascending: true })
    .order('elapsed_time', { ascending: true })
    .limit(1)
    .single();

  if (error) return null;
  return data;
};

export const saveRanking = async (ranking: Ranking) => {
  const { error } = await supabase
    .from('game_rankings')
    .insert([ranking]);
  
  if (error) throw error;
};
