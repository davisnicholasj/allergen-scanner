import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../lib/supabase';
import { Allergen } from '../types';

export function useAllergens(userId: string | undefined) {
  const [allergens, setAllergens] = useState<Allergen[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAllergens = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    const { data, error } = await supabase
      .from('allergens')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      Alert.alert('Error loading allergens', error.message);
      setError(error.message);
    } else {
      setAllergens(data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchAllergens();
  }, [fetchAllergens]);

  const addAllergen = async (name: string) => {
    if (!userId) {
      Alert.alert('Debug', 'No user session found. Please sign out and sign back in.');
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) return;
    const { error } = await supabase
      .from('allergens')
      .insert({ name: trimmed });
    if (error) {
      Alert.alert('Error adding allergen', error.message);
      setError(error.message);
    } else {
      fetchAllergens();
    }
  };

  const deleteAllergen = async (id: string) => {
    const { error } = await supabase.from('allergens').delete().eq('id', id);
    if (error) setError(error.message);
    else setAllergens((prev) => prev.filter((a) => a.id !== id));
  };

  return { allergens, loading, error, addAllergen, deleteAllergen, refetch: fetchAllergens };
}
