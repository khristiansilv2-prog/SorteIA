const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'alunos.json');

// Token oficial exigido para o cadastro
const TOKEN_OFICIAL = "IUIOF02";

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getAlunos() {
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
    }
    const data = fs.readFileSync(DB_FILE, 'utf8');
    try {
        return JSON.parse(data);
    } catch (e) {
        return [];
    }
}

// Rota da Página Pública (Alunos)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Rota da Página Administrativa (Professores / Sorteio)
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// API: Cadastrar aluno (Público)
app.post('/api/alunos', (req, res) => {
    const { nome, email, idade, turma, token, telemetria } = req.body;

    // Validação do Token de Acesso
    if (!token || token !== TOKEN_OFICIAL) {
        return res.status(400).json({ error: 'Token de validação incorreto.' });
    }

    if (!nome || !email || !idade || !turma) {
        return res.status(400).json({ error: 'Preencha todos os campos obrigatórios' });
    }

    const alunos = getAlunos();

    if (alunos.some(a => a.email.toLowerCase() === email.toLowerCase())) {
        return res.status(400).json({ error: 'Este e-mail já está cadastrado!' });
    }

    // Captura o IP direto da requisição do navegador
    const ipCliente = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const novoAluno = {
        id: Date.now().toString(),
        nome,
        email,
        idade: Number(idade),
        turma,
        dataCadastro: new Date().toISOString(),
        ip: ipCliente,                // <-- Salva o IP
        telemetria: telemetria || {}   // <-- Salva a telemetria do navegador
    };

    alunos.push(novoAluno);
    fs.writeFileSync(DB_FILE, JSON.stringify(alunos, null, 2));

    res.status(201).json({ message: 'Inscrição realizada com sucesso!', aluno: novoAluno });
});

// API: Listar alunos (Apenas Admin)
app.get('/api/alunos', (req, res) => {
    const alunos = getAlunos();
    res.json(alunos);
});

// API: Limpar banco de dados (Apenas Admin)
app.delete('/api/alunos', (req, res) => {
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2));
    res.json({ message: 'Banco de dados limpo!' });
});

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
    console.log(`Página de Alunos: http://localhost:${PORT}/`);
    console.log(`Painel Administrativo: http://localhost:${PORT}/admin`);
});