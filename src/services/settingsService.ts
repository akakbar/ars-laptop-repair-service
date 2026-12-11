/**
 * settingsService — shop profile persisted in Supabase `public.settings` (row id=1).
 */

import type { ShopSettings } from '../types'
import { supabase } from '../lib/supabase'
import { cacheLocalSettings, DEFAULT_SETTINGS } from './storageService'

export { DEFAULT_SETTINGS }

export async function getSettings(): Promise<ShopSettings> {
  const { data, error } = await supabase
    .from('settings')
    .select('owner_name, shop_name, shop_contact, shop_email, shop_address')
    .eq('id', 1)
    .maybeSingle()

  if (error || !data) {
    if (error) console.error('Error fetching settings:', error)
    return DEFAULT_SETTINGS
  }

  const settings: ShopSettings = {
    owner_name: data.owner_name,
    shop_name: data.shop_name,
    shop_contact: data.shop_contact,
    shop_email: data.shop_email,
    shop_address: data.shop_address,
    demo_password: '',
  }
  cacheLocalSettings(settings)
  return settings
}

export async function setSettings(settings: ShopSettings): Promise<void> {
  const row = {
    id: 1,
    owner_name: settings.owner_name,
    shop_name: settings.shop_name,
    shop_contact: settings.shop_contact,
    shop_email: settings.shop_email,
    shop_address: settings.shop_address,
    demo_password: '',
  }

  const { error } = await supabase.from('settings').upsert(row, { onConflict: 'id' })
  if (error) {
    throw new Error('Failed to save settings: ' + error.message)
  }
  cacheLocalSettings({ ...settings, demo_password: '' })
}
