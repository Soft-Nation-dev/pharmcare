import { useDeferredValue, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, BadgeCheck, ChevronRight, CircleCheck, LoaderCircle, MapPin, Navigation, PackageCheck, RefreshCw, Search, ShieldCheck, SlidersHorizontal, TrendingDown, WifiOff } from 'lucide-react'
import { discoveryApi, intelligenceApi, productApi, userApi } from '../../services/api.js'
import { toMedicine, toPharmacy } from '../../services/adapters.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { formatNaira, titleCase } from '../../utils/format.js'
import { CheckItem, EmptyState, MedicineTile, PageHeading, PharmacyMark, SectionHeading, StatusPill, VerifiedMark } from '../../components/UI.jsx'

function RequestState({ loading, error, empty, children }) {
  if (loading) return <EmptyState title="Loading live PharmCare data">The service may take a moment to wake up.</EmptyState>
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
  const [query, setQuery] = useState('')
  const [medicines, setMedicines] = useState([])
  const [pharmacies, setPharmacies] = useState([])
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [searching, setSearching] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const deferredQuery = useDeferredValue(query)

  useEffect(() => {
    setError('')
    Promise.all([productApi.list({ limit: 4 }), discoveryApi.pharmacies({ limit: 3 })])
      .then(([products, places]) => {
        setMedicines(products.items.map(toMedicine))
        setPharmacies(places.items.map(toPharmacy))
      })
      .catch((requestError) => setError(requestError.message))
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
      discoveryApi.medicines({ q: term, includeUnavailable: true, limit: 5 })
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
            <span><strong>pharm<span>care</span></strong><small>THE LOCAL APOTHECARY</small></span>
          </Link>
          <h1>Your local pharmacy,<br /><em>beautifully connected.</em></h1>
          <p className="hero-lede">Find medicine, compare real prices and locate verified pharmacies near you.</p>
          <div className="hero-search-stage" onFocus={() => setSearchOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearchOpen(false) }}>
            <form className={`hero-search ${searching ? 'is-searching' : ''}`} onSubmit={search} role="search">
              <span className="search-icon-wrap">{searching ? <LoaderCircle className="search-spinner" size={22} /> : <Search size={22} />}</span>
              <input value={query} onChange={(event) => { setQuery(event.target.value); setSearchOpen(true) }} minLength={2} placeholder="Try “Paracetamol 500mg”" aria-label="Search medicines" autoComplete="off" />
              <button type="submit">Search <ArrowRight size={17} /></button>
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
          <div className="quick-searches"><span>Popular</span>{['Paracetamol', 'Amoxicillin', 'Vitamin C'].map((term) => <button key={term} onClick={() => { setQuery(term); setSearchOpen(true) }}>{term}</button>)}</div>
        </div>
        <div className="hero-showcase" role="img" aria-label="Pharmacy professionals and medicine counter illustration">
          <img className="hero-pharmacy-art" src={`${import.meta.env.BASE_URL}pharmcare-hero-green.png`} alt="Pharmacy professionals around a medicine counter" />
          <div className="hero-art-caption"><span>CARE, CLOSER</span><b>Find it. Compare it. Get there.</b></div>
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
        <div className="pharmacy-card-stack">{pharmacies.map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)}</div>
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

  useEffect(() => setQuery(submittedQuery), [submittedQuery])

  useEffect(() => {
    setLoading(true)
    setError('')
    const request = submittedQuery.trim().length >= 2
      ? discoveryApi.medicines({ q: submittedQuery.trim(), prescriptionClass: prescriptionClass || undefined, includeUnavailable: true, limit: 50 })
      : productApi.list({ prescriptionClass: prescriptionClass || undefined, limit: 50 })
    request.then((result) => setItems(result.items.map(toMedicine)))
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false))
  }, [submittedQuery, prescriptionClass, reloadKey])

  function updateSearch(nextQuery, nextClass = prescriptionClass) {
    setSearchParams({ ...(nextQuery ? { q: nextQuery } : {}), ...(nextClass ? { class: nextClass } : {}) })
  }

  function submit(event) {
    event.preventDefault()
    updateSearch(query.trim())
  }

  const resultHeading = submittedQuery ? `Matches for “${submittedQuery}”` : 'Browse the medicine shelf'
  const resultSummary = loading ? 'Checking the live catalogue…' : error ? 'Catalogue status' : `${items.length} ${items.length === 1 ? 'medicine' : 'medicines'} found`

  return (
    <div className="medicine-directory-page">
      <section className="directory-hero-panel">
        <div className="directory-hero-copy">
          <span>MEDICINE DIRECTORY · NIGERIA</span>
          <h1>{page === 'results' ? 'Search, without the runaround.' : 'Find the right medicine.'}</h1>
          <p>Search products, compare available strengths and continue to participating pharmacies.</p>
        </div>
        <form className="directory-search directory-search-refined" onSubmit={submit} role="search">
          <Search size={21} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Medicine, brand or strength" aria-label="Search medicines" autoComplete="off" />
          <button className="button primary" type="submit">Search <ArrowRight size={16} /></button>
        </form>
        <div className="directory-quick-searches"><span>Popular searches</span>{['Paracetamol', 'Amoxicillin', 'Vitamin C'].map((term) => <button key={term} type="button" onClick={() => { setQuery(term); updateSearch(term) }}>{term}</button>)}</div>
      </section>

      <section className="directory-results-panel">
        <div className="directory-results-head">
          <div><span>CATALOGUE RESULTS</span><h2>{resultHeading}</h2><p>{submittedQuery ? 'Showing the closest catalogue matches across participating pharmacies.' : 'Explore available products or narrow the shelf by medicine class.'}</p></div>
          <span className="results-count"><SlidersHorizontal size={16} /> {resultSummary}</span>
        </div>
        <div className="directory-toolbar">
          <div className="filter-tabs" aria-label="Filter medicines by class">
            <button type="button" className={!prescriptionClass ? 'selected' : ''} onClick={() => updateSearch(submittedQuery, '')}>All medicines</button>
            {['otc', 'pharmacy_only', 'prescription_only'].map((value) => <button type="button" key={value} className={prescriptionClass === value ? 'selected' : ''} onClick={() => updateSearch(submittedQuery, value)}>{titleCase(value)}</button>)}
          </div>
          {(submittedQuery || prescriptionClass) && <button type="button" className="directory-clear" onClick={() => { setQuery(''); updateSearch('', '') }}>Clear filters</button>}
        </div>

        {loading && <div className="directory-skeleton-grid" aria-label="Loading medicines">{Array.from({ length: 6 }, (_, index) => <div className="directory-skeleton-card" key={index}><span /><i /><i /></div>)}</div>}
        {!loading && error && <div className="directory-status-card" role="alert"><span><WifiOff size={24} /></span><div><strong>The live catalogue is temporarily unavailable.</strong><p>{error}</p></div><button type="button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={15} /> Try again</button></div>}
        {!loading && !error && !items.length && <div className="directory-status-card"><span><Search size={24} /></span><div><strong>No medicine matched that search.</strong><p>Try a generic name, brand name or a shorter strength.</p></div><button type="button" onClick={() => { setQuery(''); updateSearch('', '') }}>Browse all</button></div>}
        {!loading && !error && !!items.length && <div className="medicine-grid directory-medicine-grid">{items.map((medicine) => <MedicineTile key={medicine.id} medicine={medicine} onClick={() => navigate(`/medicines/${medicine.id}`)} />)}</div>}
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
  const [verification, setVerification] = useState(null)
  const [verificationError, setVerificationError] = useState('')
  const [verifying, setVerifying] = useState(false)

  useEffect(() => {
    Promise.all([productApi.get(id), discoveryApi.compare(id, { limit: 10 })])
      .then(([product, offers]) => {
        setMedicine(toMedicine(product))
        setComparison(offers)
      })
      .catch((requestError) => setError(requestError.message))
  }, [id])

  async function checkRegistration() {
    setVerifying(true)
    setVerificationError('')
    try {
      setVerification(await intelligenceApi.verifyDrug(medicine.nafdacNumber, medicine.name))
    } catch (requestError) {
      setVerificationError(requestError.message)
    } finally {
      setVerifying(false)
    }
  }

  return <RequestState loading={!medicine && !error} error={error}>{medicine && <>
    <div className="back-row"><Link to="/medicines">← Back to medicines</Link><span>Medicine details</span></div>
    <section className="detail-top"><div className={`detail-art medicine-art ${medicine.color}`}><span>{medicine.image}</span><i /></div><div className="detail-copy"><div className="eyebrow">{medicine.category.toUpperCase()}</div><h1>{medicine.name}</h1><div className="detail-subtitle">{medicine.brand} <i /> {medicine.strength} <i /> {medicine.form}</div><p>{medicine.manufacturer && `Manufactured by ${medicine.manufacturer}.`} {medicine.nafdacNumber && `NAFDAC number: ${medicine.nafdacNumber}.`}</p><div className="detail-meta"><span><PackageCheck size={16} /> {comparison?.summary.pharmacyCount || 0} pharmacy listings</span><span><ShieldCheck size={16} /> {medicine.category}</span></div><button className="button primary" onClick={() => navigate(`/price-comparison?medicine=${medicine.id}`)}>Compare prices <ArrowRight size={16} /></button></div><aside className="safety-note"><ShieldCheck size={18} /><strong>Safety information</strong><p>Follow the product label, prescription requirements and advice from a qualified health professional.</p>{medicine.nafdacNumber && <button className="button secondary small-button" disabled={verifying} onClick={checkRegistration}>{verifying ? 'Checking...' : 'Check catalog snapshot'}</button>}{verification && <p><b>{titleCase(verification.decision)}</b>: {verification.reasons?.join('; ') || 'Registration matched the bundled snapshot.'}</p>}{verificationError && <p>{verificationError}</p>}</aside></section>
    <section className="dashboard-section"><SectionHeading title="Available at verified pharmacies" /><div className="offer-list">{comparison?.items.map((offer) => { const pharmacy = toPharmacy({ ...offer.pharmacy, distanceKm: offer.distanceKm }); return <div key={offer.listingId} className="offer-row"><PharmacyMark pharmacy={pharmacy} size="small" /><div><Link to={`/pharmacies/${pharmacy.id}`}><strong>{pharmacy.name}</strong></Link><small>{pharmacy.distance} · {titleCase(offer.stockStatus)}</small></div><strong>{formatNaira(offer.price)}</strong><Link to={`/pharmacies/${pharmacy.id}`} className="button secondary small-button">Details</Link></div> })}</div></section>
  </>}</RequestState>
}

function PriceComparison() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState([])
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const selectedId = searchParams.get('medicine') || products[0]?.id || ''

  useEffect(() => {
    productApi.list({ limit: 50 }).then((result) => setProducts(result.items.map(toMedicine))).catch((requestError) => setError(requestError.message))
  }, [])
  useEffect(() => {
    if (!selectedId) return
    setLoading(true)
    discoveryApi.compare(selectedId, { sortBy: 'price', limit: 50 })
      .then(setComparison).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false))
  }, [selectedId])

  const medicine = comparison ? toMedicine(comparison.product) : products.find((item) => item.id === selectedId)
  const saving = comparison?.summary.lowestPrice !== null && comparison?.summary.highestPrice !== null
    ? comparison.summary.highestPrice - comparison.summary.lowestPrice : 0
  return <>
    <PageHeading eyebrow="SMARTER LOCAL CHOICES" title="Compare prices" description="Compare pharmacy-listed prices for the exact same medicine." />
    <div className="comparison-select"><label htmlFor="compare-medicine">MEDICINE</label><select id="compare-medicine" value={selectedId} onChange={(event) => setSearchParams({ medicine: event.target.value })}>{products.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.strength}</option>)}</select><span><Navigation size={15} /> Verified listings</span></div>
    <RequestState loading={loading} error={error} empty={!comparison?.items.length}>{comparison && medicine && <><div className="comparison-summary"><div className={`summary-medicine ${medicine.color}`}><span>{medicine.image}</span></div><div><span className="eyebrow">BEST LISTED PRICE</span><h2>{medicine.name} <small>{medicine.strength}</small></h2><p>{comparison.summary.pharmacyCount} verified pharmacy listings</p></div><div className="summary-price"><span>FROM</span><strong>{formatNaira(comparison.summary.lowestPrice)}</strong></div><div className="savings"><TrendingDown size={16} /><span>Difference up to<br /><b>{formatNaira(saving)}</b></span></div></div><div className="comparison-table-wrap"><table className="data-table"><thead><tr><th>PHARMACY</th><th>AVAILABILITY</th><th>DISTANCE</th><th>PRICE</th><th /></tr></thead><tbody>{comparison.items.map((offer, index) => { const pharmacy = toPharmacy({ ...offer.pharmacy, distanceKm: offer.distanceKm }); return <tr key={offer.listingId}><td><strong>{pharmacy.name}</strong>{index === 0 && <small className="best-price"> Best price</small>}</td><td><StatusPill>{titleCase(offer.stockStatus)}</StatusPill></td><td>{pharmacy.distance}</td><td className="price-cell">{formatNaira(offer.price)}</td><td><Link className="table-action" to={`/pharmacies/${pharmacy.id}`}>View <ArrowUpRight size={14} /></Link></td></tr> })}</tbody></table></div></>}</RequestState>
    <div className="disclaimer"><ShieldCheck size={15} /><span>Prices and availability are provided by pharmacies and may change. Confirm before travelling.</span></div>
  </>
}

function PharmaciesPage() {
  const [state, setState] = useState('')
  const [lga, setLga] = useState('')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const load = (filters = {}) => {
    setLoading(true)
    setError('')
    discoveryApi.pharmacies({ ...filters, limit: 50 }).then((result) => setItems(result.items.map(toPharmacy))).catch((requestError) => setError(requestError.message)).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])
  function submit(event) { event.preventDefault(); load({ state, lga }) }
  return <><PageHeading eyebrow="VERIFIED PHARMACY DIRECTORY" title="Find pharmacies" description="Search participating pharmacies by Nigerian State and LGA." /><form className="directory-search" onSubmit={submit}><MapPin size={18} /><input value={state} onChange={(event) => setState(event.target.value)} placeholder="State, e.g. Lagos" aria-label="State" /><input value={lga} onChange={(event) => setLga(event.target.value)} placeholder="LGA, e.g. Ikeja" aria-label="LGA" /><button className="button primary">Find pharmacies</button></form><RequestState loading={loading} error={error} empty={!items.length}><div className="pharmacy-list">{items.map((pharmacy) => <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} />)}</div></RequestState></>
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
  async function submit(event) {
    event.preventDefault()
    try {
      await userApi.updateMe(token, { firstName: profile.firstName, lastName: profile.lastName, phoneNumber: profile.phoneNumber || '' })
      await refreshUser()
      setNotice('Your profile has been updated.')
    } catch (requestError) { setError(requestError.message) }
  }
  return <><PageHeading eyebrow="ACCOUNT SETTINGS" title="Your profile" description="Keep your PharmCare contact details current." /><form className="settings-form" onSubmit={submit}><SectionHeading title="Personal information" /><div className="form-grid"><label>First name<input value={profile?.firstName || ''} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} required /></label><label>Last name<input value={profile?.lastName || ''} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} required /></label><label>Email address<input value={profile?.email || ''} disabled /></label><label>Phone number<input value={profile?.phoneNumber || ''} onChange={(event) => setProfile({ ...profile, phoneNumber: event.target.value })} placeholder="+234 801 234 5678" /></label></div>{error && <p className="form-success" role="alert">{error}</p>}{notice && <p className="form-success" role="status">{notice}</p>}<button className="button primary">Save changes</button></form></>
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
