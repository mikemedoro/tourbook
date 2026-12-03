import type { Ticket } from "@/lib/ticket"
import { cn } from "@/lib/utils"

import styles from "./ticket-stub.module.css"

/**
 * Headliner size from the name's length and its longest word, so a short name
 * fills the stub and a long word ("Desaparecidos") fits without breaking.
 */
function headlinerSize(name: string) {
  const word = Math.max(...name.split(/\s+/).map((w) => w.length))
  if (name.length <= 9 && word <= 9) return styles.short
  if (name.length <= 16 && word <= 11) return styles.medium
  if (name.length <= 28 && word <= 15) return styles.long
  return styles.longest
}

/**
 * One show as a printed ticket stub. Purely presentational, and drawn at a
 * fixed size: whatever holds it decides how big it appears.
 */
export function TicketStub({ ticket, className }: { ticket: Ticket; className?: string }) {
  const place = [ticket.venue, ticket.city].filter(Boolean).join(", ")
  const no = String(ticket.no).padStart(3, "0")

  return (
    <div
      className={cn(styles.ticket, className)}
      style={{ "--paper": ticket.paper } as React.CSSProperties}
    >
      <div className={styles.frame}>
        <div className={styles.strip} aria-hidden="true">
          <span className={styles.vertical}>Admit one</span>
          <span className={cn(styles.vertical, styles.number)}>No. {no}</span>
        </div>

        <div className={styles.main}>
          <p className={styles.venue}>{place}</p>
          <div className={styles.body}>
            <p className={styles.date}>
              <span className={styles.weekday}>{ticket.weekday}</span>
              <span className={styles.day}>{ticket.day}</span>
              <span className={styles.month}>{ticket.month}</span>
              <span className={styles.year}>{ticket.year}</span>
            </p>
            <div className={styles.act}>
              <p className={cn(styles.headliner, headlinerSize(ticket.artist))}>{ticket.artist}</p>
              {ticket.support && <p className={styles.support}>With {ticket.support}</p>}
              <p className={styles.admit} aria-hidden="true">
                Keep this portion
              </p>
            </div>
          </div>
        </div>

        <div className={styles.perforation} aria-hidden="true" />

        <div className={styles.stub} aria-hidden="true">
          <p className={cn(styles.vertical, styles.stubDate)}>
            {ticket.day} {ticket.month} {ticket.year}
          </p>
          <p className={cn(styles.vertical, styles.stubVenue)}>{place}</p>
          <div className={styles.barcode}>
            <svg viewBox="0 0 1 100" preserveAspectRatio="none">
              <path d={ticket.barcode} />
            </svg>
            <span className={cn(styles.vertical, styles.serial)}>{ticket.serial}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
