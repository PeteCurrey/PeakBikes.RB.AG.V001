import { defineCloudflareConfig } from '@opennextjs/cloudflare'

export default {
  // No page cache: changes made in admin show straight away, with no extra storage to set up.
  ...defineCloudflareConfig(),
  buildCommand: 'npx next build',
}
