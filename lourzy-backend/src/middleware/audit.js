import { supabase } from '../utils/supabase.js'

// Log an action to the audit_log table
// Called from route handlers for all sensitive operations
export async function auditLog(userId, action, req = {}, metadata = {}) {
  try {
    await supabase.from('audit_log').insert({
      user_id:    userId || null,
      action,
      ip_address: req.ip || req.headers?.['x-forwarded-for'] || null,
      user_agent: req.headers?.['user-agent'] || null,
      metadata:   metadata || {},
    })
  } catch (err) {
    // Never let audit logging failure break the main request
    console.error('[Audit log error]', err.message)
  }
}

// Actions used across the app
export const AUDIT_ACTIONS = {
  // Auth
  USER_REGISTER:       'user.register',
  USER_LOGIN:          'user.login',
  USER_LOGIN_FAILED:   'user.login_failed',
  USER_LOGOUT:         'user.logout',
  USER_VERIFY_OTP:     'user.verify_otp',
  USER_OTP_FAILED:     'user.otp_failed',
  USER_OTP_RESEND:     'user.otp_resend',
  USER_PASSWORD_RESET: 'user.password_reset',

  // Profile
  PROFILE_UPDATE:      'profile.update',
  PROFILE_DELETE:      'profile.delete',

  // Orders
  ORDER_CREATE:        'order.create',
  ORDER_STATUS_UPDATE: 'order.status_update',
  PAYMENT_INITIATE:    'payment.initiate',
  PAYMENT_NOTIFY:      'payment.notify',

  // POPIA
  DATA_REQUEST:        'popia.data_request',
  DATA_EXPORT:         'popia.data_export',
  CONSENT_UPDATE:      'popia.consent_update',

  // Admin
  ADMIN_USER_VIEW:     'admin.user_view',
  ADMIN_USER_DELETE:   'admin.user_delete',
  ADMIN_PRODUCT_CREATE:'admin.product_create',
  ADMIN_PRODUCT_UPDATE:'admin.product_update',
  ADMIN_PRODUCT_DELETE:'admin.product_delete',
}
