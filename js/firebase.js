import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js';
import {
    getAuth,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithPopup,
    signOut,
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    setDoc,
    where,
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export function aguardarUsuario() {
    return new Promise((resolve) => {
        const pararDeObservar = onAuthStateChanged(auth, (usuario) => {
            pararDeObservar();
            resolve(usuario);
        });
    });
}

export function entrarComGoogle() {
    return signInWithPopup(auth, new GoogleAuthProvider());
}

export function sair() {
    return signOut(auth);
}

export async function buscarPerfil(uid) {
    const documento = await getDoc(doc(db, 'usuarios', uid));

    return documento.exists() ? documento.data() : null;
}

export function salvarPerfil(uid, dados) {
    return setDoc(doc(db, 'usuarios', uid), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true });
}

export async function listarVeterinarios() {
    const consulta = query(collection(db, 'usuarios'), where('funcao', '==', 'veterinario'));
    const resultado = await getDocs(consulta);

    return resultado.docs
        .map((documento) => ({ uid: documento.id, ...documento.data() }))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}
