import { getChatbotSettings } from '@/lib/chatbot/settings'
import { getDeliveryRules } from '@/lib/checkout/rules'
import { getServiceCategories, getWorkshopServices } from '@/lib/services/catalog'
import { getCatalogueCounts, getPublishedStorefrontBrands, searchCatalogue, type CatalogueQuery } from './catalogue'
import { getPartsLinks } from './product-page'
import { remember } from './refresh'

/** Shared answers for public pages only. Checkout and staff screens always read the database themselves. */
export const pageBrands = () => remember('brands', getPublishedStorefrontBrands, (found) => found.source === 'supabase')
export const pageChatbot = () => remember('chatbot', getChatbotSettings)
export const pageDelivery = () => remember('delivery', getDeliveryRules)
export const pageCounts = () => remember('counts', getCatalogueCounts, (counts) => counts.length > 0)
export const pageServices = () => remember('services', getWorkshopServices)
export const pageServiceCategories = () => remember('service-categories', getServiceCategories, (list) => list.length > 0)
export const pagePartsLinks = () => remember('parts-links', getPartsLinks)
export const pageSearch = (query: CatalogueQuery) => remember(`search:${JSON.stringify(query)}`, () => searchCatalogue(query), (found) => found.available)
