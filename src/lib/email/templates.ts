/** Email wording. Pure functions: no sending, no database. */
export interface EmailContent {
  subject: string
  html: string
  text: string
}

interface Parts {
  subject: string
  heading?: string
  paragraphs: string[]
  rows?: Array<[string, string]>
  link?: { label: string; url: string }
  footer?: string
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const oneLine = (value: string) => value.replace(/\s+/g, ' ').trim()

export const money = (value: unknown) =>
  new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(Number(value ?? 0))

export function formatDay(isoDate: string | null | undefined): string {
  if (!isoDate) return 'Date to be agreed'
  return new Date(`${isoDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London',
  })
}

function render({ subject, heading = subject, paragraphs, rows = [], link, footer }: Parts): EmailContent {
  const p = (t: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.55">${escapeHtml(t)}</p>`
  const table = rows.length
    ? `<table role="presentation" width="100%" style="border-collapse:collapse;margin:0 0 20px;font-size:15px">${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:9px 12px 9px 0;border-bottom:1px solid #e5e5e2;color:#5b5f62;vertical-align:top">${escapeHtml(k)}</td><td style="padding:9px 0;border-bottom:1px solid #e5e5e2;text-align:right">${escapeHtml(v)}</td></tr>`
        )
        .join('')}</table>`
    : ''
  const button = link
    ? `<p style="margin:0 0 20px"><a href="${escapeHtml(link.url)}" style="display:inline-block;background:#17191b;color:#ffffff;padding:13px 20px;text-decoration:none;font-size:15px;border-radius:4px">${escapeHtml(link.label)}</a></p>`
    : ''
  return {
    subject: oneLine(subject),
    html: `<!doctype html><html lang="en-GB"><body style="margin:0;background:#f7f7f5;color:#17191b;font-family:Arial,Helvetica,sans-serif"><div style="max-width:560px;margin:0 auto;padding:28px 20px"><p style="margin:0 0 24px;font-size:15px;font-weight:bold">Peak Bikes</p><div style="background:#ffffff;padding:26px 24px;border-radius:4px"><h1 style="margin:0 0 16px;font-size:23px;line-height:1.3;font-weight:normal">${escapeHtml(heading)}</h1>${paragraphs.map(p).join('')}${table}${button}</div>${footer ? `<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#5b5f62">${escapeHtml(footer)}</p>` : ''}</div></body></html>`,
    text: [
      heading,
      ...paragraphs,
      rows.map(([k, v]) => `${k}: ${v}`).join('\n'),
      link ? `${link.label}: ${link.url}` : '',
      footer ?? '',
    ]
      .filter(Boolean)
      .join('\n\n'),
  }
}

const firstName = (name: string) => oneLine(name).split(' ')[0] || 'there'

function orderRows(o: any, vatRegistered: boolean): Array<[string, string]> {
  const rows: Array<[string, string]> = (o.order_items ?? []).map((i: any) => [
    `${i.qty_ordered} × ${i.product_name} (${i.variant_title})`,
    money(i.line_total_gbp),
  ])
  if (Number(o.discount_total_gbp) > 0) rows.push(['Discount', `−${money(o.discount_total_gbp)}`])
  rows.push(['Delivery', Number(o.shipping_total_gbp) > 0 ? money(o.shipping_total_gbp) : 'Free'])
  rows.push(['Total paid', money(o.total_gbp)])
  if (vatRegistered) rows.push(['Includes VAT of', money(o.vat_total_gbp)])
  return rows
}

function address(a: any): string {
  return [a?.line1, a?.line2, a?.city, a?.postcode].filter(Boolean).join(', ')
}

export const orderEmails = {
  confirmation: (o: any, vatRegistered = false) =>
    render({
      subject: `Order ${o.order_number} confirmed`,
      heading: 'Thank you for your order',
      paragraphs: [
        `Hi ${firstName(o.customer_name)}, we have received your payment for order ${o.order_number}. We will email you again when it is on its way.`,
      ],
      rows: [...orderRows(o, vatRegistered), ['Delivering to', address(o.shipping_address)]],
      footer: 'Something not right? Reply to this email.',
    }),
  dispatch: (o: any, f: { carrier?: string | null; trackingNumber?: string | null; partial: boolean; lines: Array<[string, string]> }) =>
    render({
      subject: `${f.partial ? 'Part of order' : 'Order'} ${o.order_number} is on its way`,
      paragraphs: [
        `Hi ${firstName(o.customer_name)}, these items have been dispatched.${f.partial ? ' We will email you again when the rest leave.' : ''}`,
      ],
      rows: [
        ...f.lines,
        ...(f.carrier ? [['Carrier', f.carrier] as [string, string]] : []),
        ...(f.trackingNumber ? [['Tracking number', f.trackingNumber] as [string, string]] : []),
      ],
      footer: 'Something not right? Reply to this email.',
    }),
  readyToCollect: (o: any) =>
    render({
      subject: `Order ${o.order_number} is ready to collect`,
      paragraphs: [
        `Hi ${firstName(o.customer_name)}, your order is ready to collect from our Chesterfield workshop. Please bring your order number.`,
      ],
      rows: [['Order number', o.order_number]],
      footer: 'Need to change your collection? Reply to this email.',
    }),
  refund: (o: any, refundedGbp: number) =>
    render({
      subject: `Refund for order ${o.order_number}`,
      paragraphs: [
        `Hi ${firstName(o.customer_name)}, we have sent a refund to the card you paid with. Your bank decides how long it takes to appear.`,
      ],
      rows: [['Total refunded', money(refundedGbp)], ['Order total', money(o.total_gbp)]],
      footer: 'Something not right? Reply to this email.',
    }),
}

function bookingRows(b: any): Array<[string, string]> {
  const rows: Array<[string, string]> = [
    ['Reference', b.booking_reference],
    ['Service', b.selected_service_title],
    ['Bike', [b.bike_manufacturer, b.bike_model].filter(Boolean).join(' ') || b.bike_type],
    ['Date', formatDay(b.requested_date)],
  ]
  if (b.requested_window) rows.push(['Time', b.requested_window])
  rows.push([
    'Where',
    b.channel === 'mobile'
      ? [b.service_address_line1, b.service_city, b.service_postcode].filter(Boolean).join(', ')
      : 'Peak Bikes workshop, Chesterfield',
  ])
  return rows
}

const bookingFooter = 'Need to change or cancel? Reply to this email.'

export const bookingEmails = {
  received: (b: any) =>
    render({
      subject: `We have your booking request ${b.booking_reference}`,
      paragraphs: [
        `Hi ${firstName(b.customer_name)}, thank you. This is a request, not a confirmed appointment. We will email you to confirm a time.`,
      ],
      rows: bookingRows(b),
      footer: bookingFooter,
    }),
  confirmed: (b: any) =>
    render({
      subject: `Booking ${b.booking_reference} confirmed`,
      paragraphs: [`Hi ${firstName(b.customer_name)}, your appointment is confirmed.`],
      rows: bookingRows(b),
      footer: bookingFooter,
    }),
  reminder: (b: any) =>
    render({
      subject: `Reminder: your booking is tomorrow (${b.booking_reference})`,
      heading: 'Your booking is tomorrow',
      paragraphs: [`Hi ${firstName(b.customer_name)}, a quick reminder about your appointment.`],
      rows: bookingRows(b),
      footer: bookingFooter,
    }),
  estimate: (b: any) => {
    const labour = Number(b.quoted_labour_gbp ?? 0)
    const parts = Number(b.parts_estimate_gbp ?? 0)
    return render({
      subject: `Estimate to approve for ${b.booking_reference}`,
      paragraphs: [
        `Hi ${firstName(b.customer_name)}, we have looked at your bike and prepared an estimate.`,
        'We will not start this work until you approve it. Reply to this email to approve or decline.',
      ],
      rows: [
        ['Service', b.selected_service_title],
        ['Labour', money(labour)],
        ['Parts (estimate)', money(parts)],
        ['Total', money(labour + parts)],
      ],
      footer: 'Questions about the work? Reply to this email.',
    })
  },
  awaiting_parts: (b: any) =>
    render({
      subject: `Waiting for parts: ${b.booking_reference}`,
      paragraphs: [
        `Hi ${firstName(b.customer_name)}, we are waiting for parts before we can finish your bike. We will email you when it is ready.`,
      ],
      rows: [['Reference', b.booking_reference], ['Service', b.selected_service_title]],
      footer: 'Questions? Reply to this email.',
    }),
  ready: (b: any) =>
    render({
      subject: `Your bike is ready to collect (${b.booking_reference})`,
      heading: 'Your bike is ready to collect',
      paragraphs: [
        `Hi ${firstName(b.customer_name)}, the work is finished and your bike is ready at our Chesterfield workshop.`,
        ...(b.completed_work_summary ? [`Work done: ${b.completed_work_summary}`] : []),
      ],
      rows: [['Reference', b.booking_reference], ['Service', b.selected_service_title]],
      footer: 'Questions? Reply to this email.',
    }),
  cancelled: (b: any) =>
    render({
      subject: `Booking ${b.booking_reference} cancelled`,
      paragraphs: [`Hi ${firstName(b.customer_name)}, this booking has been cancelled.`],
      rows: bookingRows(b),
      footer: 'Did not expect this? Reply to this email.',
    }),
}

/** Never repeats what was typed: the address is unverified, so the form could be used to send spam. */
export const enquiryReceived = () =>
  render({
    subject: 'We have received your enquiry',
    paragraphs: ['Thank you for contacting Peak Bikes. We have your message and will reply by email.'],
    footer: 'If you did not contact us, please ignore this email.',
  })

export const newsletterConfirm = (confirmUrl: string) =>
  render({
    subject: 'Please confirm your email address',
    paragraphs: ['Someone asked for Peak Bikes news at this address. Confirm below to join the list.'],
    link: { label: 'Confirm my address', url: confirmUrl },
    footer: 'If this was not you, ignore this email. You will not be added.',
  })

export const staffAlert = (subject: string, rows: Array<[string, string]>, url: string) =>
  render({ subject, paragraphs: [], rows, link: { label: 'Open in admin', url } })
