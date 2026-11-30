export const API_BASE = "http://localhost:8000/api/v1";

export function getHeaders() {
    const token = localStorage.getItem("sd_access_token");
    return {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    };
}

async function apiFetch(url, options = {}) {
    try {
        return await fetch(url, options);
    } catch {
        const err = new Error("Servidor indisponível. Verifique se o backend está rodando.");
        err.isNetworkError = true;
        throw err;
    }
}

async function handleResponse(res) {
    if (res.status === 401) {
        // Token expirado — tenta renovar automaticamente
        const renovado = await renovarToken();
        if (!renovado) {
            localStorage.clear();
            window.location.href = "/pages/login/index.html";
            return null;
        }
        return null; // chamador deve repetir a requisição
    }
    if (!res.ok) {
        const erro = await res.json().catch(() => ({}));
        throw Object.assign(new Error(res.statusText), { status: res.status, data: erro });
    }
    return res.json();
}

// ── Auth ─────────────────────────────────────────────────────────────────────

export async function login(username, password) {
    const res = await apiFetch(`${API_BASE}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
    });
    // Aqui o 401 significa credenciais inválidas (não token expirado): não usar o fluxo de
    // renovação do handleResponse, que recarrega a página e esconde a mensagem de erro.
    if (!res.ok) {
        const erro = await res.json().catch(() => ({}));
        throw Object.assign(new Error(res.statusText), { status: res.status, data: erro });
    }
    return res.json();
}

export async function renovarToken() {
    const refresh = localStorage.getItem("sd_refresh_token");
    if (!refresh) return false;
    const res = await apiFetch(`${API_BASE}/auth/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem("sd_access_token", data.access);
    return true;
}

export async function logout() {
    const refresh = localStorage.getItem("sd_refresh_token");
    await fetch(`${API_BASE}/auth/logout/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ refresh }),
    }).catch(() => {});
    localStorage.clear();
    window.location.href = "/pages/login/index.html";
}

export async function cadastrar(dados) {
    const res = await apiFetch(`${API_BASE}/auth/cadastro/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dados),
    });
    return handleResponse(res);
}

// ── Categorias ───────────────────────────────────────────────────────────────

// Sem parâmetro: só ativas (formulário de chamado). todas=true: inclui inativas (somente staff).
export async function getCategorias({ todas = false } = {}) {
    const res = await apiFetch(`${API_BASE}/categorias/${todas ? "?todas=1" : ""}`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

export async function criarCategoria(dados) {
    const res = await apiFetch(`${API_BASE}/categorias/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(dados),
    });
    return handleResponse(res);
}

export async function atualizarCategoria(id, dados) {
    const res = await apiFetch(`${API_BASE}/categorias/${id}/`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(dados),
    });
    return handleResponse(res);
}

export async function excluirCategoria(id) {
    const res = await apiFetch(`${API_BASE}/categorias/${id}/`, {
        method: "DELETE",
        headers: getHeaders(),
    });
    // 204 não tem corpo, então não passa pelo res.json() do handleResponse.
    if (res.status === 204) return true;
    return handleResponse(res);
}

// ── Chamados ─────────────────────────────────────────────────────────────────

export async function getChamados(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await apiFetch(`${API_BASE}/chamados/${query ? "?" + query : ""}`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

export async function getChamado(id) {
    const res = await apiFetch(`${API_BASE}/chamados/${id}/`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

export async function criarChamado(dados) {
    const res = await apiFetch(`${API_BASE}/chamados/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(dados),
    });
    return handleResponse(res);
}

export async function cancelarChamado(id, motivo = "") {
    const res = await apiFetch(`${API_BASE}/chamados/${id}/cancelar/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ motivo }),
    });
    return handleResponse(res);
}

export async function atualizarChamado(id, dados) {
    const res = await apiFetch(`${API_BASE}/chamados/${id}/`, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify(dados),
    });
    return handleResponse(res);
}

// ── Comentários ───────────────────────────────────────────────────────────────

export async function getComentarios(chamadoId) {
    const res = await apiFetch(`${API_BASE}/chamados/${chamadoId}/comentarios/`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

export async function adicionarComentario(chamadoId, texto) {
    const res = await apiFetch(`${API_BASE}/chamados/${chamadoId}/comentarios/`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ texto }),
    });
    return handleResponse(res);
}

// ── Histórico ─────────────────────────────────────────────────────────────────

export async function getHistorico(chamadoId) {
    const res = await apiFetch(`${API_BASE}/chamados/${chamadoId}/historico/`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

// ── Usuários ──────────────────────────────────────────────────────────────────

// Todos os usuários da plataforma, inclusive inativos (somente staff).
export async function getUsuariosCadastrados() {
    const res = await apiFetch(`${API_BASE}/usuarios/cadastrados/`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}

// ── Notificações ──────────────────────────────────────────────────────────────

export async function getNotificacoes() {
    const res = await apiFetch(`${API_BASE}/notificacoes/`, {
        headers: getHeaders(),
    });
    return handleResponse(res);
}
