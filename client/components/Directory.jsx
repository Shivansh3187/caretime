import { useState } from 'react'
import { ArrowRight, ArrowUpDown, BadgeCheck, BriefcaseBusiness, ChevronDown, Search, Stethoscope } from 'lucide-react'
import { useResource } from '../api'
import { relativeDay, clock } from '../dates'
import { Portrait, Status } from './Common'

function DoctorCard({ doctor, open }) {
  const { nextSlot } = doctor
  return <article className="card doctor">
    <div className="flex gap-4 items-center">
      <Portrait doctor={doctor} />
      <div>
        <h3 className="flex items-center gap-1.5">{doctor.name}
          <BadgeCheck className="verified" size={19} aria-label="Clinic doctor" />
        </h3>
        <p className="specialty">{doctor.specialty}</p>
        <p className="muted flex items-center gap-2 text-sm"><BriefcaseBusiness size={15} />
          {doctor.experience} years experience</p>
      </div>
    </div>
    <div className="availability">
      <span className="flex gap-2 items-center"><i className={nextSlot ? 'dot' : ''} />Next available</span>
      <strong>{nextSlot ? relativeDay(nextSlot) + ', ' + clock(nextSlot) : 'Check dates'}</strong>
    </div>
    <button className="primary w-full" onClick={() => open(doctor)}>Book appointment <ArrowRight size={18} /></button>
  </article>
}

export default function Directory({ open }) {
  const resource = useResource('/doctors')
  const [query, setQuery] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [sort, setSort] = useState('default')
  const doctors = resource.data ?? []
  const specialties = [...new Set(doctors.map(d => d.specialty))].sort()
  const matches = doctors.filter(d =>
    (!specialty || specialty === d.specialty) &&
    (d.name + ' ' + d.specialty).toLowerCase().includes(query.trim().toLowerCase()))
  if (sort === 'soon') matches.sort((a, b) => (a.nextSlot || 'z').localeCompare(b.nextSlot || 'z'))
  if (sort === 'experience') matches.sort((a, b) => b.experience - a.experience)
  if (sort === 'name') matches.sort((a, b) => a.name.localeCompare(b.name))

  return <>
    <section className="hero">
      <img src="/calendar.png" alt="" />
      <h1>Find your doctor</h1>
      <p>Choose a specialist and book a time that works for you.</p>
      <div className="searchbar">
        <div className="control grow">
          <Search size={21} />
          <input type="search" aria-label="Search doctors" placeholder="Search by name or specialty"
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <div className="control filter">
          <Stethoscope size={20} />
          <select aria-label="Specialty" value={specialty} onChange={e => setSpecialty(e.target.value)}>
            <option value="">All specialties</option>
            {specialties.map(value => <option key={value}>{value}</option>)}
          </select>
          <ChevronDown size={17} />
        </div>
      </div>
    </section>
    <div className="results">
      <h2>Doctors <span className="count">{matches.length}</span></h2>
      <div className="control sort">
        <ArrowUpDown size={16} />
        <select aria-label="Sort doctors" value={sort} onChange={e => setSort(e.target.value)}>
          <option value="default">Sort by</option><option value="soon">Earliest slot</option>
          <option value="experience">Experience</option><option value="name">Name</option>
        </select>
        <ChevronDown size={16} />
      </div>
    </div>
    <Status resource={resource} />
    {resource.data && !matches.length && <div className="state">
      {doctors.length ? 'No doctors match your search.' : 'No doctors are listed yet.'}
      {doctors.length > 0 && <button className="link" onClick={() => { setQuery(''); setSpecialty('') }}>Clear filters</button>}
    </div>}
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
      {matches.map(d => <DoctorCard key={d.id} doctor={d} open={open} />)}
    </div>
    <p className="muted text-center text-sm mt-7">All times are in Indian Standard Time (IST).</p>
  </>
}
