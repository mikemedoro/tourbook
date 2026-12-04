import { milestone, type Ticket } from "@/lib/ticket"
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
 * One show as a used ticket: printed whole, then torn at the perforation the
 * way an usher tears it, so what's left is the part you keep. Purely
 * presentational, and drawn at a fixed size: whatever holds it decides how big
 * it appears.
 */
export function TicketStub({
  ticket,
  keepsake = false,
  stamp: showStamp = true,
  className,
}: {
  ticket: Ticket
  /** Smaller and set down crooked, for a show page's side column */
  keepsake?: boolean
  /**
   * The milestone stamp ("First show"). Only the owner sees every one of their
   * shows, so to anyone else the count skips private ones and the stamp could
   * land on the wrong stub.
   */
  stamp?: boolean
  className?: string
}) {
  const place = [ticket.venue, ticket.city].filter(Boolean).join(", ")
  const stamp = showStamp ? milestone(ticket.no) : null

  return (
    // The shadow is on the outer box and the tear on the inner one: a clip-path
    // would cut a box-shadow off, but a drop-shadow filter above it follows the tear
    <div className={cn(styles.ticket, keepsake && styles.keepsake, className)}>
      <div
        className={styles.paper}
        style={{ "--paper": ticket.paper, clipPath: ticket.tear } as React.CSSProperties}
      >
        <div className={styles.frame}>
          <div className={styles.strip} aria-hidden="true">
            <span className={styles.vertical}>Admit one</span>
            {ticket.no !== null && (
              <span className={cn(styles.vertical, styles.number)}>
                No. {String(ticket.no).padStart(3, "0")}
              </span>
            )}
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
                <p className={cn(styles.headliner, headlinerSize(ticket.artist))}>
                  {ticket.artist}
                </p>
                {ticket.support && <p className={styles.support}>With {ticket.support}</p>}
                <p className={styles.admit} aria-hidden="true">
                  Keep this portion
                </p>
              </div>
            </div>
          </div>

          <div className={styles.perforation} aria-hidden="true" />

          {stamp && (
            <p className={styles.stamp} aria-hidden="true">
              {stamp}
            </p>
          )}

          {/* What's left of the torn-off stub: the edge of its printed date */}
          <div className={styles.stub} aria-hidden="true">
            <p className={cn(styles.vertical, styles.stubDate)}>
              {ticket.day} {ticket.month} {ticket.year}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
