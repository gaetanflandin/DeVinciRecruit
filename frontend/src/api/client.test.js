import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, setAuthToken, setUnauthorizedHandler } from './client'

const jsonResponse = (status, body) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

afterEach(() => {
  vi.unstubAllGlobals()
  setAuthToken(null)
  setUnauthorizedHandler(() => {})
})

describe('apiFetch', () => {
  it('envoie le corps en JSON et renvoie la réponse', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(201, { id: 1 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/students', { method: 'POST', body: { firstName: 'Alice' } })).resolves.toEqual({ id: 1 })
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/students')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(options.body).toBe('{"firstName":"Alice"}')
  })

  it('renvoie null pour un 204', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))
    await expect(apiFetch('/students/1', { method: 'DELETE' })).resolves.toBeNull()
  })

  it.each([
    ['{ error: "message" }', { error: 'Student not found' }],
    ['{ error: true, message }', { error: true, message: 'Student not found' }],
  ])('unifie le format d’erreur %s', async (_, body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(404, body)))
    const error = await apiFetch('/students/9').catch((err) => err)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, message: 'Student not found' })
  })

  it('renvoie le statut 0 quand le serveur ne répond pas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(apiFetch('/students')).rejects.toMatchObject({ status: 0 })
  })

  it('envoie le jeton de la session et signale un jeton refusé', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { error: true, message: 'Invalid or expired token' }))
    const onUnauthorized = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    setAuthToken('jeton-123')
    setUnauthorizedHandler(onUnauthorized)

    await expect(apiFetch('/auth/me')).rejects.toMatchObject({ status: 401 })
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer jeton-123')
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it("ne ferme pas de session pour un 401 sans jeton (ex : mauvais mot de passe)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(401, { error: true, message: 'Invalid email or password' }))
    const onUnauthorized = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    setUnauthorizedHandler(onUnauthorized)

    await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({ status: 401 })
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Authorization')
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
