import Joi from 'joi'

// Wrap a Joi schema into an Express middleware
export function validate(schema, target = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[target], {
      abortEarly: false,
      stripUnknown: true,
    })
    if (error) {
      const details = error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }))
      return res.status(400).json({ error: 'Validation failed', details })
    }
    req[target] = value
    next()
  }
}

// ── Schemas ────────────────────────────────────────────────────
export const schemas = {
  register: Joi.object({
    firstName:        Joi.string().trim().min(1).max(50).required(),
    lastName:         Joi.string().trim().min(1).max(50).required(),
    email:            Joi.string().email().lowercase().required(),
    phone:            Joi.string().pattern(/^[+\d\s\-()]{7,20}$/).optional().allow(''),
    password:         Joi.string().min(8).max(72)
                        .pattern(/[A-Z]/, 'uppercase')
                        .pattern(/[0-9]/, 'number')
                        .required()
                        .messages({
                          'string.pattern.name': 'Password must include at least one {{#name}} character',
                        }),
    consentPOPIA:     Joi.boolean().valid(true).required()
                        .messages({ 'any.only': 'You must accept the POPIA consent to register' }),
    consentMarketing: Joi.boolean().default(false),
    otpMethod:        Joi.string().valid('email', 'sms').default('email'),
  }),

  login: Joi.object({
    email:    Joi.string().email().lowercase().required(),
    password: Joi.string().required(),
  }),

  verifyOTP: Joi.object({
    email: Joi.string().email().lowercase().required(),
    code:  Joi.string().length(6).pattern(/^\d+$/).required()
               .messages({ 'string.length': 'Code must be exactly 6 digits' }),
  }),

  resendOTP: Joi.object({
    email: Joi.string().email().lowercase().required(),
  }),

  updateProfile: Joi.object({
    firstName: Joi.string().trim().min(1).max(50),
    lastName:  Joi.string().trim().min(1).max(50),
    phone:     Joi.string().pattern(/^[+\d\s\-()]{7,20}$/).allow(''),
    address:   Joi.object({
      street:   Joi.string().max(100).allow(''),
      suburb:   Joi.string().max(100).allow(''),
      city:     Joi.string().max(100).allow(''),
      province: Joi.string().max(100).allow(''),
      postcode: Joi.string().max(10).allow(''),
      country:  Joi.string().max(100).default('South Africa'),
    }).optional(),
  }),

  createOrder: Joi.object({
    items: Joi.array().items(
      Joi.object({
        productId: Joi.string().required(),
        size:      Joi.string().required(),
        qty:       Joi.number().integer().min(1).max(10).required(),
      })
    ).min(1).required(),
    shippingAddress: Joi.object({
      street:   Joi.string().max(100).required(),
      suburb:   Joi.string().max(100).allow(''),
      city:     Joi.string().max(100).required(),
      province: Joi.string().max(100).required(),
      postcode: Joi.string().max(10).required(),
      country:  Joi.string().max(100).default('South Africa'),
    }).required(),
    notes: Joi.string().max(500).allow(''),
  }),

  createProduct: Joi.object({
    name:        Joi.string().trim().min(1).max(100).required(),
    category:    Joi.string().valid('Tops', 'Bottoms', 'Co-ords').required(),
    price:       Joi.number().integer().min(1).required()
                   .description('Price in cents (R420 = 42000)'),
    stock:       Joi.number().integer().min(0).required(),
    description: Joi.string().max(1000).allow(''),
    sizes:       Joi.array().items(Joi.string().valid('XS','S','M','L','XL','XXL')).min(1).required(),
    imageUrls:   Joi.array().items(Joi.string().uri()).default([]),
  }),

  dataRequest: Joi.object({
    type:  Joi.string().valid('access','correction','deletion','restriction','objection').required(),
    notes: Joi.string().max(500).allow(''),
  }),

  updateOrderStatus: Joi.object({
    status: Joi.string().valid('pending','processing','shipped','delivered','cancelled','refunded').required(),
    trackingNumber: Joi.string().max(100).allow(''),
  }),
}
