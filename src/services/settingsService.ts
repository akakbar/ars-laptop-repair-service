import { supabase } from '../lib/supabase'
import type { ShopSettings } from '../types'

export const DEFAULT_SETTINGS: ShopSettings = {
  owner_name: 'Mechanic',
  shop_name: 'Laptop Repair Shop',
  shop_contact: '',
  shop_email: '',
  shop_address: '',
  demo_password: 'password',
}

export async function getSettings(): Promise<ShopSettings> {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .single()

  if (error || !data) {
    console.error('Error fetching settings:', error)
    return DEFAULT_SETTINGS
  }

  return {
    owner_name: data.owner_name,
    shop_name: data.shop_name,
    shop_contact: data.shop_contact,
    shop_email: data.shop_email,
    shop_address: data.shop_address,
    demo_password: data.demo_password,
  }
}

export async function setSettings(settings: ShopSettings): Promise<void> {
  const { error } = await supabase
    .from('settings')
    .update({
      owner_name: settings.owner_name,
      shop_name: settings.shop_name,
      shop_contact: settings.shop_contact,
      shop_email: settings.shop_email,
      shop_address: settings.shop_address,
      demo_password: settings.demo_password,
    })
    .eq('id', 1)

  if (error) {
    console.error('Error updating settings:', error)
    throw error
  }
}
