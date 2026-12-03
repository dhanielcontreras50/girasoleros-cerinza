import { expect, it } from 'vitest'
import { AJUSTES_BASE, estadoDia, hora12, mensajeConfirmacion, mensajeDisponibilidad, proximosLibres, sumarHoras, telWa, turnosDe } from './agenda'
import { parse } from './fechas'
import type { Reserva } from './tipos'

const a = { ...AJUSTES_BASE, dias: [6, 0], horas: ['08:00', '10:00'], precio: 10000, mapa: 'https://maps.app.goo.gl/x' }
const r = (fecha: string, hora: string, personas: number, estado: Reserva['estado'] = 'confirmada') =>
  ({ id: fecha + hora + personas, fecha, hora, personas, nombre: 'Ana López', telefono: '', anticipo: 0, nota: '', estado })
const ref = parse('2026-10-23') // viernes

it('formatea horas', () => {
  expect(hora12('08:00')).toBe('8:00 a. m.')
  expect(hora12('14:30')).toBe('2:30 p. m.')
  expect(hora12('12:00')).toBe('12:00 p. m.')
  expect(sumarHoras('14:00', 2)).toBe('16:00')
})

it('una reserva confirmada ocupa la hora', () => {
  const rs = [r('2026-10-24', '08:00', 4), r('2026-10-24', '10:00', 4, 'pendiente'), r('2026-10-24', '10:00', 5, 'cancelada')]
  const ts = turnosDe('2026-10-24', a, rs)
  expect(ts.map(t => t.ocupado)).toEqual([true, false])
  expect(estadoDia('2026-10-24', a, {}, [], ref)).toBe('libre')
  expect(estadoDia('2026-10-24', a, {}, rs, ref)).toBe('pocos')
  expect(estadoDia('2026-10-24', a, {}, [...rs, r('2026-10-24', '10:00', 2)], ref)).toBe('lleno')
  expect(estadoDia('2026-10-26', a, {}, [], ref)).toBe('cerrado') // lunes
  expect(estadoDia('2026-10-26', a, { '2026-10-26': { abierto: true, motivo: 'Festivo' } }, [], ref)).toBe('libre')
  expect(estadoDia('2026-10-25', a, { '2026-10-25': { abierto: false, motivo: 'Lluvia' } }, [], ref)).toBe('cerrado')
  expect(estadoDia('2026-10-18', a, {}, [], ref)).toBe('pasado')
})

it('arma el mensaje con los próximos días libres', () => {
  const rs = [r('2026-10-24', '08:00', 2)]
  expect(proximosLibres(a, {}, rs, ref)[0]).toMatchObject({ fecha: '2026-10-24' })
  // el sábado a las 9 a. m. ya no se ofrece el turno de las 8
  const sab = parse('2026-10-24'), nueve = new Date(2026, 9, 24, 9, 0)
  expect(proximosLibres({ ...a }, {}, [], sab, nueve)[0].turnos.map(t => t.hora)).toEqual(['10:00'])
  const m = mensajeDisponibilidad(a, {}, rs, [], ref)
  expect(m).toContain('Sábado, 24 de octubre: 10:00 a. m.')
  expect(m).not.toContain('Sábado, 24 de octubre: 8:00')
  expect(m).toContain('$10.000 por persona')
  expect(m).toContain('https://maps.app.goo.gl/x')
  const c = mensajeConfirmacion({ ...r('2026-10-24', '10:00', 3), anticipo: 10000 }, a)
  expect(c).toContain('¡Hola, Ana!')
  expect(c).toContain('De 10:00 a. m. a 12:00 p. m.')
  expect(c).toContain('saldo $20.000')
})

it('arma el saludo con firma, temporada, lo que incluye y el recorrido', () => {
  const b = { ...a, dias: [3, 6, 0], firma: 'Daniel Contreras', desde: '2026-12-12', hasta: '2027-01-31', incluye: 'una degustación de semillas de girasol tostado', recorrido: 25 }
  const m = mensajeDisponibilidad(b, {}, [], [], parse('2026-12-02'), new Date(2026, 11, 2, 22, 0))
  expect(m).toContain('Hablas con Daniel Contreras, de Girasoleros Cerinza.')
  expect(m).toContain('disponibles a partir del 12 de diciembre hasta el 31 de enero')
  expect(m).toContain('$10.000 por persona e incluye una degustación de semillas de girasol tostado')
  expect(m).toContain('dura en promedio 25 minutos y el tiempo dentro del cultivo es de 2 horas en total')
  expect(m).toContain('• Sábado, 12 de diciembre')
  expect(m).not.toContain('Domingo, 6 de diciembre')
  expect(estadoDia('2026-12-06', b, {}, [], parse('2026-12-02'))).toBe('cerrado')
  expect(estadoDia('2027-02-06', b, {}, [], parse('2026-12-02'))).toBe('cerrado')
})

it('prepara el número para WhatsApp', () => {
  expect(telWa('310 123 4567')).toBe('573101234567')
  expect(telWa('+57 310 1234567')).toBe('573101234567')
  expect(telWa('')).toBe('')
})
