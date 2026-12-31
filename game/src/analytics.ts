// Google Analytics: visits and a few game events. Names, emails and ages must never be passed to track().
import { PORTAL } from './online'

/** The Measurement ID, G-XXXXXXXXXX. While it is empty, nothing is loaded from Google. */
const ID = 'G-6Z2VKNR9E6'

// Google's consent rules cover the EEA, the UK and Switzerland. Nobody is asked there, so nothing is stored on those devices.
const ASK_FIRST = 'AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK'.split(' ')

const w = window as unknown as { dataLayer: unknown[] }
// Google's script only reads real `arguments` objects, not arrays.
function gtag(..._: unknown[]) { w.dataLayer.push(arguments) }

// Copies of the game on other sites must not report here.
const on = !!ID && import.meta.env.PROD && !PORTAL && location.hostname === 'hideout-havoc.aivon.co'

export function startAnalytics() {
  if (!on) return
  w.dataLayer = []
  const noAds = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }
  gtag('consent', 'default', { ...noAds, analytics_storage: 'denied', region: ASK_FIRST })
  gtag('consent', 'default', { ...noAds, analytics_storage: 'granted' })
  gtag('js', new Date())
  // Google sets its cookie for all of aivon.co and ignores cookie_domain here (tested 2026-12-28). Reports stay separate.
  gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`
  document.head.append(script)
}

export const track = (event: 'sign_up' | 'level_start' | 'level_end', about: { level_name?: string; success?: boolean } = {}) => {
  if (on) gtag('event', event, about)
}

/** For a visitor who turns out to be too young: nothing more is sent until the page is opened again. */
export const stopAnalytics = () => { if (on) Object.assign(window, { [`ga-disable-${ID}`]: true }) }
