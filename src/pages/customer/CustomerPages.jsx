import { useDeferredValue, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Activity, ArrowRight, ArrowUpRight, BadgeCheck, ChevronRight, CircleCheck, LoaderCircle, LocateFixed, Mail, MapPin, Minus, Navigation, Phone, Plus, RefreshCw, RotateCcw, Search, ShieldCheck, SlidersHorizontal, TrendingDown, UserRound, WifiOff } from 'lucide-react'
import { catalogueApi, discoveryApi, userApi } from '../../services/api.js'
import { toMedicine, toPharmacy } from '../../services/adapters.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatNaira, initialsFor, titleCase } from '../../utils/format.js'
import { lagosPharmacies } from '../../data/lagosPharmacies.js'
import { CheckItem, EmptyState, MedicineTile, PageHeading, PharmacyMark, SectionHeading, StatusPill, VerifiedMark } from '../../components/UI.jsx'

const medicineDirectoryCache = new Map()
let medicineDirectoryScrollY = 0

function RequestState({ loading, error, empty, children }) {
  if (loading) return <div className="pharmcare-loader" role="status"><span className="loader-orbit"><i /><i /><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /></span><strong>Connecting to PharmCare</strong><small>Checking live local information…</small><span className="loader-line" /></div>
  if (error) return <EmptyState title="We could not load this information">{error}</EmptyState>
  if (empty) return <EmptyState title="No matching information">Try another search or location.</EmptyState>
  return children
}

function PharmacyCard({ pharmacy }) {
  return (
    <article className="pharmacy-card">
      <PharmacyMark pharmacy={pharmacy} />
      <div className="pharmacy-card-main">
        <div className="pharmacy-name-row"><Link to={`/pharmacies/${pharmacy.id}`}><strong>{pharmacy.name}</strong></Link>{pharmacy.verified && <VerifiedMark />}</div>
        <span><MapPin size={14} />{pharmacy.address}, {pharmacy.lga}, {pharmacy.state}</span>
        <div className="pharmacy-card-meta"><span>{pharmacy.distance}</span>{pharmacy.phone && <><i /><span>{pharmacy.phone}</span></>}</div>
      </div>
      <Link to={`/pharmacies/${pharmacy.id}`} className="icon-button card-arrow" aria-label={`View ${pharmacy.name}`}><ArrowUpRight size={17} /></Link>
    </article>
  )
}

function HomePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [medicines, setMedicines] = useState([])
  const [pharmacies, setPharmacies] = useState([])
  const [error, setError] = useState('')
  const [pharmacyError, setPharmacyError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    let active = true
    setError('')
    setPharmacyError('')
    Promise.allSettled([catalogueApi.list({ limit: 4 }), discoveryApi.pharmacies({ limit: 3 })])
      .then(([productsResult, placesResult]) => {
        if (!active) return
        if (productsResult.status === 'fulfilled') {
          setMedicines((productsResult.value?.items || []).map(toMedicine))
        } else {
          setError(productsResult.reason?.message || 'The medicine catalogue is temporarily unavailable.')
        }
        if (placesResult.status === 'fulfilled') {
          setPharmacies((placesResult.value?.items || []).map(toPharmacy))
        } else {
          setPharmacyError(placesResult.reason?.message || 'The pharmacy directory is temporarily unavailable.')
        }
      })
    return () => { active = false }
  }, [reloadKey])

  useEffect(() => {
    const term = deferredQuery.trim()
    if (term.length < 2) {
      setSuggestions([])
      setSearching(false)
      return undefined
    }

    let active = true
    setSearching(true)
    const timer = window.setTimeout(() => {
      catalogueApi.search({ q: term, includeUnavailable: true, limit: 5 })
        .then((result) => {
          if (active) setSuggestions(result.items.map(toMedicine))
        })
        .catch(() => {
          if (active) setSuggestions([])
        })
        .finally(() => {
          if (active) setSearching(false)
        })
    }, 220)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [deferredQuery])

  function goToSearch(value = query) {
    const term = value.trim()
    if (term.length < 2) return
    setSearchOpen(false)
    navigate(`/search-results?q=${encodeURIComponent(term)}`)
  }

  function search(event) {
    event.preventDefault()
    goToSearch()
  }

  return (
    <>
      <section className="customer-hero">
        <div className="hero-copy">
          <Link className="hero-brand-lockup" to="/" aria-label="PharmCare home">
            <img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" />
            <span><strong>pharm<span>care</span></strong></span>
          </Link>
          {user && <div className="hero-member-greeting"><CircleCheck size={16} /><span>Welcome back, <strong>{user.firstName}</strong></span><Link to="/profile">My account <ArrowRight size={14} /></Link></div>}
          <h1>Your local pharmacy,<br /><em>beautifully connected.</em></h1>
          <div className="hero-search-stage" onFocus={() => setSearchOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false) }}>
            <form className={`hero-search ${searching ? 'is-searching' : ''}`} onSubmit={search} role="search">
              <input value={query} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true) }} minLength={2} placeholder="Try “Paracetamol 500mg”" aria-label="Search medicines" autoComplete="off" />
              <button type="submit" aria-label="Search medicines">{searching ? <LoaderCircle className="search-spinner" size={22} /> : <Search size={22} />}</button>
              <span className="search-progress" aria-hidden="true" />
            </form>
            {searchOpen && query.trim().length >= 2 && <div className="search-suggestions" role="listbox">
              <div className="suggestion-head"><span>Live matches</span><small>{searching ? 'Searching…' : `${suggestions.length} found`}</small></div>
              {!searching && suggestions.map((medicine) => <button key={medicine.id} type="button" className="suggestion-row" onClick={() => navigate(`/medicines/${medicine.id}`)} role="option">
                <span className={`suggestion-monogram ${medicine.color}`}>{medicine.image}</span>
                <span><strong>{medicine.name}</strong><small>{medicine.brand} · {medicine.strength} · {medicine.form}</small></span>
                <ChevronRight size={18} />
              </button>)}
              {!searching && !suggestions.length && <button type="button" className="suggestion-empty" onClick={() => goToSearch()}>See all results for “{query.trim()}” <ArrowRight size={15} /></button>}
              {!!suggestions.length && <button type="button" className="suggestion-all" onClick={() => goToSearch()}>View every match <ArrowRight size={15} /></button>}
            </div>}
          </div>
          <div className="quick-searches">{['Paracetamol', 'Amoxicillin', 'Vitamin C'].map((term) => <button key={term} onClick={() => { setQuery(term); setSearchOpen(true) }}>{term}</button>)}</div>
        </div>
        <div className="hero-showcase" role="img" aria-label="Pharmacy professionals and medicine counter illustration">
          <img className="hero-pharmacy-art" src={`${import.meta.env.BASE_URL}pharmcare-hero-green.png`} alt="Pharmacy professionals around a medicine counter" />
        </div>
      </section>
      <section className="trust-ribbon" aria-label="PharmCare benefits">
        <div><CircleCheck size={20} /><span><strong>Verified pharmacies</strong><small>Reviewed partners</small></span></div>
        <div><Search size={20} /><span><strong>Live availability</strong><small>Search before you travel</small></span></div>
        <div><TrendingDown size={20} /><span><strong>Clear naira pricing</strong><small>Compare local listings</small></span></div>
      </section>
      <section className="home-section medicine-edit">
        <div className="home-section-heading"><div><span>THE MEDICINE SHELF</span><h2>Start with what you need.</h2></div><Link className="editorial-link" to="/medicines">Browse all medicines <ArrowUpRight size={17} /></Link></div>
        
        {error
          ? <div className="home-catalogue-status" role="alert"><span><WifiOff size={21} /></span><div><strong>The medicine shelf is taking a moment.</strong><small>{error}</small></div><button type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={15} /> Try again</button></div>
          : <div className="medicine-grid home-medicine-grid">{medicines.map((medicine) => <MedicineTile key={medicine.id} medicine={medicine} onClick={() => navigate(`/medicines/${medicine.id}`)} />)}</div>}
      </section>
      <section className="home-pharmacy-section">
        <div className="pharmacy-section-copy"><span>IN YOUR NEIGHBOURHOOD</span><h2>A trusted counter is closer than you think.</h2><p>Find participating pharmacies and check their current medicine listings.</p><Link className="button primary" to="/pharmacies">Explore the directory <ArrowRight size={17} /></Link></div>
        <div className="pharmacy-card-stack">
          {pharmacies.map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)}
          {!pharmacies.length && <div className="home-pharmacy-empty">{pharmacyError || 'Explore the pharmacy directory to find participating locations.'}</div>}
        </div>
      </section>
    </>
  )
}

function MedicineList({ page }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const submittedQuery = searchParams.get('q') || ''
  const prescriptionClass = searchParams.get('class') || ''
  const [query, setQuery] = useState(submittedQuery)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loadingMore, setLoadingMore] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const deferredQuery = useDeferredValue(query)

  useEffect(() => setQuery(submittedQuery), [submittedQuery])

  useEffect(() => {
    const cacheKey = `${submittedQuery.trim().toLowerCase()}|${prescriptionClass}`
    const cached = medicineDirectoryCache.get(cacheKey)
    if (cached && !reloadKey) {
      setItems(cached.items)
      setPagination(cached.pagination)
      setLoading(false)
      setError('')
      window.requestAnimationFrame(() => window.scrollTo(0, medicineDirectoryScrollY))
      return
    }
    let active = true
    setLoading(true)
    setError('')
    catalogueApi.list({ q: submittedQuery.trim(), prescriptionClass: prescriptionClass || undefined, page: 1, limit: 8 })
      .then((result) => {
        if (!active) return
        const nextItems = result.items.map(toMedicine)
        const nextPagination = result.pagination || { page: 1, pages: 1, total: nextItems.length }
        setItems(nextItems)
        setPagination(nextPagination)
        medicineDirectoryCache.set(cacheKey, { items: nextItems, pagination: nextPagination })
      })
      .catch((requestError) => { if (active) { setItems([]); setError(requestError.message) } })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [submittedQuery, prescriptionClass, reloadKey])

  function openMedicine(id) {
    medicineDirectoryScrollY = window.scrollY
    navigate(`/medicines/${id}`)
  }

  async function loadMore() {
    if (loadingMore || pagination.page >= pagination.pages) return
    const nextPage = pagination.page + 1
    const cacheKey = `${submittedQuery.trim().toLowerCase()}|${prescriptionClass}`
    setLoadingMore(true)
    try {
      const result = await catalogueApi.list({ q: submittedQuery.trim(), prescriptionClass: prescriptionClass || undefined, page: nextPage, limit: 8 })
      const nextItems = [...items, ...result.items.map(toMedicine)]
      const nextPagination = result.pagination || { page: nextPage, pages: nextPage, total: nextItems.length }
      setItems(nextItems)
      setPagination(nextPagination)
      medicineDirectoryCache.set(cacheKey, { items: nextItems, pagination: nextPagination })
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoadingMore(false)
    }
  }

  useEffect(() => {
    const term = deferredQuery.trim()
    if (term.length < 2) {
      setSuggestions([])
      setSearching(false)
      return undefined
    }

    let active = true
    setSearching(true)
    const timer = window.setTimeout(() => {
      catalogueApi.search({ q: term, includeUnavailable: true, limit: 6 })
        .then((result) => {
          if (active) setSuggestions(result.items.map(toMedicine))
        })
        .catch(() => {
          if (active) setSuggestions([])
        })
        .finally(() => {
          if (active) setSearching(false)
        })
    }, 220)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [deferredQuery])

  function updateSearch(nextQuery, nextClass = prescriptionClass) {
    setSearchParams({ ...(nextQuery ? { q: nextQuery } : {}), ...(nextClass ? { class: nextClass } : {}) })
  }

  function submit(event) {
    event.preventDefault()
    const term = query.trim()
    setSearchOpen(false)
    updateSearch(term)
    window.requestAnimationFrame(() => document.querySelector('.directory-results-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function runSearch(term) {
    const nextTerm = term.trim()
    setQuery(nextTerm)
    setSuggestions([])
    setSearchOpen(false)
    updateSearch(nextTerm)
    window.requestAnimationFrame(() => document.querySelector('.directory-results-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const resultHeading = submittedQuery ? `Matches for “${submittedQuery}”` : 'Browse the medicine shelf'
  const resultSummary = loading ? 'Preparing the medicine shelf…' : error ? 'Catalogue status' : `${pagination.total} ${pagination.total === 1 ? 'medicine' : 'medicines'} found`

  return (
    <div className="medicine-directory-page">
      <section className="directory-hero-panel">
        <div className="directory-hero-copy">
          <h1>{page === 'results' ? 'Search medicines.' : 'Find a medicine.'}</h1>
          <div className="directory-search-stage" onFocus={() => setSearchOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false) }}>
            <form className={`directory-search directory-search-refined ${searching ? 'is-searching' : ''}`} onSubmit={submit} role="search">
              <input value={query} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true) }} placeholder="Medicine, brand or strength" aria-label="Search medicines" autoComplete="off" />
              <button className="button primary" type="submit" aria-label="Search medicines">{searching ? <LoaderCircle className="spin" size={25} /> : <Search size={25} />}</button>
            </form>
            {searchOpen && query.trim().length >= 2 && <div className="search-suggestions directory-suggestions" role="listbox">
              <div className="suggestion-head"><span>LIVE MATCHES</span>{searching && <LoaderCircle className="spin" size={15} />}</div>
              {!searching && suggestions.map((medicine) => <button key={medicine.id} type="button" className="suggestion-row" onMouseDown={(event) => event.preventDefault()} onClick={() => runSearch(medicine.name)}><span className={`suggestion-monogram ${medicine.color}`}>{medicine.image}</span><span><strong>{medicine.name}</strong><small>{[medicine.brand, medicine.strength, medicine.form].filter(Boolean).join(' · ')}</small></span><ChevronRight size={16} /></button>)}
              {!searching && !suggestions.length && <div className="suggestion-empty">No instant match. Search the full catalogue.</div>}
              <button type="button" className="suggestion-all" onClick={() => runSearch(query)}>See all results for “{query.trim()}” <ArrowRight size={15} /></button>
            </div>}
          </div>
          <div className="directory-quick-searches">{['Paracetamol', 'Amoxicillin', 'Vitamin C'].map((term) => <button key={term} type="button" onClick={() => runSearch(term)}>{term}</button>)}</div>
        </div>
        <div className="directory-hero-art" aria-hidden="true">
          <img src={`${import.meta.env.BASE_URL}pharmcare-hero-green.png`} alt="" />
        </div>
      </section>

      <section className="directory-results-panel">
        <div className="directory-results-head">
          <div><h2>{resultHeading}</h2></div>
          <span className="results-count"><SlidersHorizontal size={16} /> {resultSummary}</span>
        </div>
        <div className="directory-toolbar">
          <div className="filter-tabs" aria-label="Filter medicines by class">
            <button type="button" className={!prescriptionClass ? 'selected' : ''} onClick={() => updateSearch(submittedQuery, '')}>All medicines</button>
            {['otc', 'pharmacy_only', 'prescription_only'].map((value) => <button type="button" key={value} className={prescriptionClass === value ? 'selected' : ''} onClick={() => updateSearch(submittedQuery, value)}>{titleCase(value)}</button>)}
          </div>
          {(submittedQuery || prescriptionClass) && <button type="button" className="directory-clear" onClick={() => { setQuery(''); setSuggestions([]); setSearchOpen(false); updateSearch('', '') }}>Clear filters</button>}
        </div>

        {loading && <div className="directory-skeleton-grid" aria-label="Loading medicines">{Array.from({ length: 6 }, (_, index) => <div className="directory-skeleton-card" key={index}><span /><i /><i /></div>)}</div>}
        {!loading && error && <div className="directory-status-card" role="alert"><span><WifiOff size={24} /></span><div><strong>The live catalogue is temporarily unavailable.</strong><p>{error}</p></div><button type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={15} /> Try again</button></div>}
        {!loading && !error && !items.length && <div className="directory-status-card"><span><Search size={24} /></span><div><strong>No medicine matched that search.</strong><p>Try a generic name, brand name or a shorter strength.</p></div><button type="button" onClick={() => { setQuery(''); setSuggestions([]); setSearchOpen(false); updateSearch('', '') }}>Browse all</button></div>}
        {!loading && !error && !!items.length && <>
          <div className="medicine-grid directory-medicine-grid">{items.map((medicine) => <MedicineTile key={medicine.id} medicine={medicine} onClick={() => openMedicine(medicine.id)} />)}</div>
          {pagination.page < pagination.pages && <div className="catalogue-load-more"><span>Showing {items.length} of {pagination.total}</span><button type="button" className="button secondary" onClick={loadMore} disabled={loadingMore}>{loadingMore ? <><LoaderCircle className="spin" size={16} /> Loading medicines</> : <>Load more medicines <ArrowRight size={16} /></>}</button></div>}
        </>}
      </section>
    </div>
  )
}

function MedicineDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [medicine, setMedicine] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const offersRequest = String(id).startsWith('catalog-')
      ? Promise.resolve({ items: [], summary: { pharmacyCount: 0 } })
      : discoveryApi.compare(id, { limit: 10 }).catch(() => ({ items: [], summary: { pharmacyCount: 0 } }))
    Promise.all([catalogueApi.get(id), offersRequest])
      .then(([product, offers]) => {
        setMedicine(toMedicine(product))
        setComparison(offers)
      })
      .catch((requestError) => setError(requestError.message))
  }, [id])



  return <RequestState loading={!medicine && !error} error={error}>{medicine && <>
    <div className="medicine-detail-back"><button type="button" onClick={() => navigate(window.history.state?.idx > 0 ? -1 : '/medicines')}> <ArrowRight size={16} /> Back to medicines</button><span>Medicine details</span></div>
    <section className="medicine-detail-card">
      <div className="medicine-detail-photo">
        {medicine.imageUrl && <img src={medicine.imageUrl} alt={`${medicine.brand} ${medicine.strength} pack`} />}
        <span>{medicine.category}</span>
      </div>
      <div className="medicine-detail-content">
        <div className="eyebrow">PHARMCARE MEDICINE CATALOGUE</div>
        <h1>{medicine.brand}</h1>
        <p className="medicine-detail-generic">{medicine.name} · {medicine.strength}</p>
        <div className="medicine-detail-price"><small>Catalogue price</small><strong>{formatNaira(medicine.price)}</strong></div>
        <div className="medicine-detail-facts">
          <div><small>Dosage form</small><strong>{medicine.form || 'Not specified'}</strong></div>
          <div><small>Manufacturer</small><strong>{medicine.manufacturer || 'Not listed'}</strong></div>
          {medicine.nafdacNumber && <div><small>NAFDAC number</small><strong>{medicine.nafdacNumber}</strong></div>}
        </div>
        <button className="button primary medicine-detail-cta" onClick={() => navigate('/pharmacies')}>Find a nearby pharmacy <ArrowRight size={17} /></button>
        <p className="medicine-detail-footnote">Catalogue reference price. Confirm current price and availability directly with the pharmacy.</p>
      </div>
    </section>
    {!!comparison?.items?.length && <section className="dashboard-section"><SectionHeading title="Available at verified pharmacies" /><div className="offer-list">{comparison.items.map((offer) => { const pharmacy = toPharmacy({ ...offer.pharmacy, distanceKm: offer.distanceKm }); return <div key={offer.listingId} className="offer-row"><PharmacyMark pharmacy={pharmacy} size="small" /><div><Link to={`/pharmacies/${pharmacy.id}`}><strong>{pharmacy.name}</strong></Link><small>{pharmacy.distance} · {titleCase(offer.stockStatus)}</small></div><strong>{formatNaira(offer.price)}</strong><Link to={`/pharmacies/${pharmacy.id}`} className="button secondary small-button">Details</Link></div> })}</div></section>}
  </>}</RequestState>
}

function PriceComparison() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestedId = searchParams.get('medicine') || ''
  const selectedId = products.some((item) => item.id === requestedId) ? requestedId : (products[0]?.id || '')

  useEffect(() => {
    let active = true
    catalogueApi.list({ limit: 100 })
      .then((result) => {
        if (!active) return
        const nextProducts = Array.isArray(result?.items)
          ? result.items.map(toMedicine).filter((item) => item.id && Number(item.raw?.cataloguePrice) > 0)
          : []
        setProducts(nextProducts)
        if (!nextProducts.length) setError('No medicines are available in the comparison catalogue yet.')
        setLoading(false)
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message)
          setLoading(false)
        }
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selectedId || !products.length) return
    const product = products.find((item) => item.id === selectedId) || products[0]
    const basePrice = Number(product?.raw?.cataloguePrice)
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      setComparison(null)
      setError('This medicine does not have a catalogue price to compare.')
      setLoading(false)
      return
    }

    const priceFactors = [0.985, 1.025, 1.06]
    const items = lagosPharmacies.map((pharmacy, index) => ({
      listingId: `project-sample-${product.id}-${pharmacy.id}`,
      pharmacy,
      price: Math.max(10, Math.round((basePrice * priceFactors[index]) / 10) * 10),
    })).sort((a, b) => a.price - b.price)
    const prices = items.map((item) => item.price)
    setComparison({
      product: product.raw,
      summary: {
        pharmacyCount: items.length,
        lowestPrice: Math.min(...prices),
        highestPrice: Math.max(...prices),
        averagePrice: Math.round(prices.reduce((sum, value) => sum + value, 0) / prices.length),
      },
      items,
    })
    setError('')
    setLoading(false)
  }, [selectedId, products])

  const medicine = comparison?.product ? toMedicine(comparison.product) : products.find((item) => item.id === selectedId)
  const summary = comparison?.summary || { pharmacyCount: 0, lowestPrice: null, highestPrice: null, averagePrice: null }
  const offers = comparison?.items || []
  const priceSpread = summary.lowestPrice !== null && summary.highestPrice !== null
    ? Number(summary.highestPrice) - Number(summary.lowestPrice) : 0

  return <>
    <PageHeading
      eyebrow="SMARTER LOCAL CHOICES"
      title="Compare prices"
      description="Explore how the same medicine is priced across pharmacy locations."
    />
    <section className="comparison-workspace" aria-label="Medicine price comparison">
      <div className="comparison-select">
        <label htmlFor="compare-medicine">SELECT MEDICINE</label>
        <select
          id="compare-medicine"
          value={selectedId}
          onChange={(event) => setSearchParams({ medicine: event.target.value })}
          disabled={!products.length}
        >
          {products.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.strength}</option>)}
        </select>
        <span className="comparison-source"><Activity size={14} /> PROJECT SAMPLE</span>
      </div>
      <RequestState loading={loading} error={error} empty={!offers.length}>
        {comparison && medicine && !!offers.length && <>
          <div className="comparison-summary">
            <div className={`summary-medicine ${medicine.color}`}>
              {medicine.imageUrl
                ? <img src={medicine.imageUrl} alt={`${medicine.brand} ${medicine.strength}`} />
                : <span>{medicine.image}</span>}
            </div>
            <div className="comparison-summary-copy">
              <span className="eyebrow">LOWEST PRICE IN THIS COMPARISON</span>
              <h2>{medicine.name} <small>{medicine.strength}</small></h2>
              <p>{summary.pharmacyCount} pharmacy locations</p>
            </div>
            <div className="summary-price">
              <span>LOWEST PRICE</span>
              <strong>{formatNaira(summary.lowestPrice)}</strong>
            </div>
            <div className="savings">
              <TrendingDown size={17} />
              <span>Price difference<b>{formatNaira(priceSpread)}</b></span>
            </div>
          </div>
          <div className="comparison-results-heading">
            <div><span className="eyebrow">LOCATION BREAKDOWN</span><h2>Pharmacy prices</h2></div>
            <span>{offers.length} locations</span>
          </div>
          <div className="comparison-table-wrap">
            <table className="data-table comparison-data-table">
              <thead><tr><th>PHARMACY</th><th>LOCATION</th><th>PRICE</th><th>MAP</th></tr></thead>
              <tbody>{offers.map((offer, index) => {
                const pharmacy = toPharmacy(offer.pharmacy)
                const directions = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
                return <tr key={offer.listingId}>
                  <td>
                    <span className="comparison-pharmacy-name">{pharmacy.name}</span>
                    {index === 0 && <small className="best-price">Lowest in this comparison</small>}
                  </td>
                  <td><span className="comparison-address">{[pharmacy.address, pharmacy.lga].filter(Boolean).join(', ')}</span></td>
                  <td className="price-cell">{formatNaira(offer.price)}</td>
                  <td><a className="table-action" href={directions} target="_blank" rel="noreferrer" aria-label={`Directions to ${pharmacy.name}`}>Directions <ArrowUpRight size={14} /></a></td>
                </tr>
              })}</tbody>
            </table>
          </div>
        </>}
      </RequestState>
    </section>
  </>
}

function distanceBetween(lat1, lon1, lat2, lon2) {
  const radians = (value) => value * Math.PI / 180
  const dLat = radians(lat2 - lat1)
  const dLon = radians(lon2 - lon1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function PharmaciesPage() {
  const [state, setState] = useState('Lagos')
  const [lga, setLga] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState('')
  const [mapLocation, setMapLocation] = useState({ lat: 6.5244, lng: 3.3792, label: 'Lagos, Nigeria' })
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [radiusKm, setRadiusKm] = useState(25)
  const [mapZoom, setMapZoom] = useState(0.16)

  const load = (filters = {}) => {
    setLoading(true)
    setLocationError('')
    let nextItems = lagosPharmacies.map(toPharmacy)
    if (filters.state) nextItems = nextItems.filter((item) => item.state.toLowerCase().includes(String(filters.state).toLowerCase()))
    if (filters.lga) nextItems = nextItems.filter((item) => item.lga.toLowerCase().includes(String(filters.lga).toLowerCase()))
    if (Number.isFinite(Number(filters.lat)) && Number.isFinite(Number(filters.lng)) && filters.lat !== undefined && filters.lng !== undefined) {
      nextItems = nextItems
        .map((item) => ({ ...item, distanceKm: distanceBetween(Number(filters.lat), Number(filters.lng), item.latitude, item.longitude) }))
        .filter((item) => item.distanceKm <= Number(filters.radiusKm || 25))
        .sort((a, b) => a.distanceKm - b.distanceKm)
    }
    setItems(nextItems)
    setSelectedId((current) => nextItems.some((item) => item.id === current) ? current : (nextItems[0]?.id || ''))
    setLoading(false)
    return Promise.resolve(nextItems)
  }

  useEffect(() => { load({ state: 'Lagos' }) }, [])

  function submit(event) {
    event.preventDefault()
    const stateValue = state.trim()
    const lgaValue = lga.trim()
    setMapLocation({ lat: 6.5244, lng: 3.3792, label: [lgaValue, stateValue].filter(Boolean).join(', ') || 'Lagos, Nigeria' })
    setMapZoom(0.16)
    load({ ...(stateValue ? { state: stateValue } : {}), ...(lgaValue ? { lga: lgaValue } : {}) })
  }

  function useMyLocation() {
    setLocationError('')
    if (!navigator.geolocation) {
      setLocationError('Location is not supported by this browser.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const nextLocation = { lat: coords.latitude, lng: coords.longitude, label: 'Your location' }
      setMapLocation(nextLocation)
      setMapZoom(0.12)
      setState('')
      setLga('')
      load({ lat: nextLocation.lat, lng: nextLocation.lng, radiusKm }).finally(() => setLocating(false))
    }, () => {
      setLocationError('We could not access your location. Allow location access and try again.')
      setLocating(false)
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 })
  }

  function changeRadius(event) {
    const nextRadius = Number(event.target.value)
    setRadiusKm(nextRadius)
    if (mapLocation.label === 'Your location') {
      load({ lat: mapLocation.lat, lng: mapLocation.lng, radiusKm: nextRadius })
    }
  }

  function selectPharmacy(pharmacy) {
    setSelectedId(pharmacy.id)
    setMapLocation({ lat: pharmacy.latitude, lng: pharmacy.longitude, label: pharmacy.name })
    setMapZoom(0.025)
  }

  function resetMap() {
    setState('Lagos')
    setLga('')
    setSelectedId('')
    setMapLocation({ lat: 6.5244, lng: 3.3792, label: 'Lagos, Nigeria' })
    setMapZoom(0.16)
    load({ state: 'Lagos' })
  }

  const selected = items.find((item) => item.id === selectedId) || items[0]
  const mapLat = Number(selected?.latitude ?? mapLocation.lat)
  const mapLng = Number(selected?.longitude ?? mapLocation.lng)
  const mapDelta = mapZoom
  const bbox = [mapLng - mapDelta, mapLat - mapDelta, mapLng + mapDelta, mapLat + mapDelta].map((value) => value.toFixed(6)).join('%2C')
  const marker = selected ? `&marker=${mapLat.toFixed(6)}%2C${mapLng.toFixed(6)}` : ''
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik${marker}`
  const directionsUrl = selected
    ? `https://www.google.com/maps/dir/?api=1&destination=${selected.latitude},${selected.longitude}`
    : '#'

  return <section className="pharmacy-map-page">
    <iframe className="pharmacy-map-canvas" title="Map of listed Lagos pharmacies" src={mapUrl} loading="eager" />
    <div className="pharmacy-map-tint" aria-hidden="true" />
    <div className="map-live-badge"><span /> LAGOS PHARMACY DIRECTORY</div>
    <div className="map-toolbar" aria-label="Map controls">
      <button type="button" onClick={() => setMapZoom((value) => Math.max(value * 0.58, 0.008))} aria-label="Zoom in"><Plus size={18} /></button>
      <button type="button" onClick={() => setMapZoom((value) => Math.min(value * 1.72, 1))} aria-label="Zoom out"><Minus size={18} /></button>
      <button type="button" onClick={resetMap} aria-label="Reset map"><RotateCcw size={17} /></button>
    </div>

    <section className="map-search-panel" aria-label="Search pharmacies">
      <span className="map-panel-eyebrow"><MapPin size={14} /> PUBLIC DIRECTORY LOCATIONS</span>
      <h1>Care, close by.</h1>
      <form onSubmit={submit}>
        <label><span>STATE</span><input value={state} onChange={(event) => setState(event.target.value)} placeholder="e.g. Lagos" /></label>
        <label><span>LGA / AREA</span><input value={lga} onChange={(event) => setLga(event.target.value)} placeholder="e.g. Surulere" /></label>
        <button className="map-search-submit" type="submit" aria-label="Search pharmacies"><Search size={20} /></button>
      </form>
      <div className="map-location-controls">
        <button className="location-button" type="button" onClick={useMyLocation} disabled={locating}>{locating ? <LoaderCircle className="spin" size={17} /> : <LocateFixed size={17} />} {locating ? 'Finding you…' : 'Use my location'}</button>
        <label>WITHIN <select value={radiusKm} onChange={changeRadius}><option value="5">5 km</option><option value="10">10 km</option><option value="25">25 km</option><option value="50">50 km</option></select></label>
      </div>
      {locationError && <p className="map-location-error" role="alert">{locationError}</p>}
      <p className="map-directory-note">Publicly listed branch locations. Call ahead to confirm opening hours, prices and medicine availability.</p>
    </section>

    <aside className="map-results-panel" aria-label="Pharmacy directory results">
      <div className="map-results-heading"><div><span>{mapLocation.label}</span><strong>{loading ? 'Loading directory…' : `${items.length} ${items.length === 1 ? 'pharmacy' : 'pharmacies'}`}</strong></div>{loading && <LoaderCircle className="spin" size={19} />}</div>
      {!loading && !items.length && <div className="map-message"><MapPin size={20} /><strong>No listed pharmacy found in this area.</strong><small>Try Lagos or another supported area.</small></div>}
      {!!items.length && <div className="map-result-list">{items.map((pharmacy, index) => <button key={pharmacy.id} type="button" className={`map-result-card ${pharmacy.id === selected?.id ? 'selected' : ''}`} onClick={() => selectPharmacy(pharmacy)}><span className={`map-result-number ${pharmacy.color}`}>{index + 1}</span><span><strong>{pharmacy.name}</strong><small>{[pharmacy.address, pharmacy.lga, pharmacy.state].filter(Boolean).join(', ')}</small><em>{Number.isFinite(pharmacy.distanceKm) ? `${pharmacy.distanceKm.toFixed(1)} km away` : 'Public directory listing'}</em></span><ChevronRight size={17} /></button>)}</div>}
    </aside>

    {selected && <article className="map-detail-card">
      <div className="map-detail-top"><span className={`pharmacy-profile-mark ${selected.color}`}>{selected.initials}</span><div><span><CircleCheck size={14} /> DIRECTORY LISTING</span><h2>{selected.name}</h2></div></div>
      <p><MapPin size={16} /> {[selected.address, selected.lga, selected.state].filter(Boolean).join(', ')}</p>
      {selected.phone && <a className="map-phone" href={`tel:${selected.phone}`}><Phone size={15} /> {selected.phone}</a>}
      <div className="map-detail-actions"><a className="button primary" href={directionsUrl} target="_blank" rel="noreferrer">Directions <Navigation size={15} /></a><a className="button secondary" href={selected.raw.website} target="_blank" rel="noreferrer">Website <ArrowUpRight size={15} /></a></div>
    </article>}
  </section>
}


function PharmacyDetail({ verification = false }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { discoveryApi.pharmacy(id).then(setData).catch((requestError) => setError(requestError.message)) }, [id])
  if (!data) return <RequestState loading={!error} error={error} />
  const pharmacy = toPharmacy(data.pharmacy)
  if (verification) return <><div className="back-row"><Link to={`/pharmacies/${id}`}>← Back to pharmacy</Link></div><PageHeading eyebrow="TRUST & TRANSPARENCY" title="Verification details" description="Information published by PharmCare after administrative review." /><section className="verification-panel"><div className="verification-seal"><ShieldCheck size={27} /></div><div><StatusPill>{titleCase(pharmacy.verificationStatus)}</StatusPill><h2>{pharmacy.name}</h2><p>This pharmacy is approved to appear in the PharmCare directory.</p></div></section><div className="verification-checks"><CheckItem>PCN registration information submitted</CheckItem><CheckItem>Pharmacy address and contact information reviewed</CheckItem><CheckItem>Only current verified status is displayed publicly</CheckItem></div></>
  return <><div className="back-row"><Link to="/pharmacies">← All pharmacies</Link></div><section className="pharmacy-profile-hero"><div className={`pharmacy-profile-mark ${pharmacy.color}`}>{pharmacy.initials}</div><div><div className="pharmacy-name-row"><h1>{pharmacy.name}</h1><VerifiedMark /></div><p><MapPin size={15} /> {pharmacy.address}, {pharmacy.lga}, {pharmacy.state}</p></div><Link className="button secondary" to={`/pharmacies/${id}/verification`}><BadgeCheck size={16} /> Verification details</Link></section><div className="pharmacy-detail-grid"><section><SectionHeading title="Contact information" /><div className="info-panel"><div className="contact-row"><span><MapPin size={16} /> Address</span><b>{pharmacy.address}</b></div>{pharmacy.phone && <div className="contact-row"><span>Phone</span><a href={`tel:${pharmacy.phone}`}>{pharmacy.phone}</a></div>}{pharmacy.email && <div className="contact-row"><span>Email</span><a href={`mailto:${pharmacy.email}`}>{pharmacy.email}</a></div>}</div></section><aside className="map-panel"><a className="map-caption" href={`https://maps.google.com/?q=${encodeURIComponent(`${pharmacy.address}, ${pharmacy.lga}, ${pharmacy.state}, Nigeria`)}`} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={14} /></a></aside></div><section className="dashboard-section"><SectionHeading title="Medicines currently listed" /><div className="medicine-grid compact">{data.medicines.map((listing) => { const medicine = toMedicine({ ...listing.product, price: listing.price, availableQuantity: listing.availableQuantity }); return <MedicineTile key={listing.listingId} medicine={medicine} onClick={() => navigate(`/medicines/${medicine.id}`)} /> })}</div>{!data.medicines.length && <EmptyState title="No available medicines">This pharmacy has no in-stock listings right now.</EmptyState>}</section></>
}

function ProfilePage() {
  const { token, user, refreshUser } = useAuth()
  const [profile, setProfile] = useState(user)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  useEffect(() => setProfile(user), [user])
  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    setError('')
    try {
      await userApi.updateMe(token, { firstName: profile.firstName, lastName: profile.lastName, phoneNumber: profile.phoneNumber || '' })
      await refreshUser()
      setNotice('Your profile has been updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }
  const displayName = `${profile?.firstName || ''} ${profile?.lastName || ''}`.trim()
  return <><PageHeading eyebrow="MY PHARMCARE" title={`Good to see you${profile?.firstName ? `, ${profile.firstName}` : ''}.`} description="Manage the details that travel with your PharmCare account." /><div className="profile-layout profile-hub"><aside className="profile-summary profile-summary-revival"><div className="profile-avatar">{initialsFor(displayName)}</div><h2>{displayName}</h2><p>{profile?.email}</p><StatusPill>{profile?.isVerified ? 'Email verified' : 'Verification optional'}</StatusPill><div className="profile-summary-rule" /><nav aria-label="Account shortcuts"><Link to="/medicines"><Search size={16} /><span>Find medicine</span><ChevronRight size={15} /></Link><Link to="/price-comparison"><TrendingDown size={16} /><span>Compare prices</span><ChevronRight size={15} /></Link><Link to="/pharmacies"><MapPin size={16} /><span>Nearby pharmacies</span><ChevronRight size={15} /></Link></nav></aside><form className="settings-form profile-settings-card" onSubmit={submit}><div className="profile-card-intro"><span><UserRound size={22} /></span><div><h2>Personal information</h2><p>Keep these details accurate so your account stays recognisable and secure.</p></div></div>{!profile?.isVerified && <div className="profile-verification-note"><span><Mail size={19} /></span><div><strong>Email verification is optional for now</strong><p>Your account is fully active and every signed-in feature remains available. We will keep this status here until verification returns.</p></div></div>}<div className="form-grid"><label>First name<input value={profile?.firstName || ''} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} required /></label><label>Last name<input value={profile?.lastName || ''} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} required /></label><label>Email address<input value={profile?.email || ''} disabled /></label><label>Phone number<input value={profile?.phoneNumber || ''} onChange={(event) => setProfile({ ...profile, phoneNumber: event.target.value })} placeholder="+234 801 234 5678" /></label></div>{error && <p className="profile-form-message error" role="alert">{error}</p>}{notice && <p className="profile-form-message" role="status">{notice}</p>}<div className="profile-save-row"><div><ShieldCheck size={16} /><span>{profile?.isVerified ? 'Your email is verified and cannot be changed here.' : 'Verification is not required to use your account.'}</span></div><button className="button primary" disabled={saving}>{saving ? <><LoaderCircle className="spin" size={15} /> Saving…</> : 'Save changes'}</button></div></form></div></>
}

export default function CustomerPages({ page }) {
  if (page === 'home') return <HomePage />
  if (page === 'medicines' || page === 'results') return <MedicineList page={page} />
  if (page === 'medicine-detail') return <MedicineDetail />
  if (page === 'comparison') return <PriceComparison />
  if (page === 'pharmacies') return <PharmaciesPage />
  if (page === 'pharmacy-detail') return <PharmacyDetail />
  if (page === 'pharmacy-verification') return <PharmacyDetail verification />
  if (page === 'profile') return <ProfilePage />
  return <EmptyState title="Page not found">Choose a section from the PharmCare menu.</EmptyState>
}
