// --- Import confetti ---
import confetti from 'canvas-confetti';

document.addEventListener('DOMContentLoaded', () => {

    // --- DOM Elements ---
    const loadingScreen = document.getElementById('loading-screen');
    const openInviteBtn = document.getElementById('open-invite-btn');
    const inviteCard = document.getElementById('invite-card');
    const mapBtn = document.getElementById('map-btn');
    const confirmBtn = document.getElementById('confirm-btn');
    const refuseBtn = document.getElementById('refuse-btn');
    const muteBtn = document.getElementById('mute-btn');
    const adminBtn = document.getElementById('admin-btn');
    const confirmationModal = document.getElementById('confirmation-modal');
    const refusalModal = document.getElementById('refusal-modal');
    const adminPanel = document.getElementById('admin-panel');
    const closeButtons = document.querySelectorAll('.close-btn');
    const confirmationForm = document.getElementById('confirmation-form');
    const refusalForm = document.getElementById('refusal-form');
    const guestDetailsContainer = document.getElementById('guest-details-container');

    // --- Audio Context & Sounds ---
    let audioContext;
    const sounds = {};
    let isMusicMuted = false;
    let currentMusic = null;
    const WHATSAPP_NUMBER = "5521991939669";
    const ADMIN_PASSWORD = "012026";

    /**
     * Initializes the Web Audio API and loads all sound effects.
     * This should be called on the first user interaction.
     */
    async function initAudio() {
        if (audioContext) return; // Already initialized

        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
            // Resume context if it was suspended by browser policies
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
            }
            const soundFiles = {
                background: 'background_music.mp3',
                admin: 'admin_music.mp3',
                open: 'open_sound.mp3',
                confirm: 'confirm_sound.mp3',
                refuse: 'refuse_sound.mp3',
                confetti: 'confetti_sound.mp3'
            };

            const promises = Object.keys(soundFiles).map(async (key) => {
                const response = await fetch(soundFiles[key]);
                const arrayBuffer = await response.arrayBuffer();
                const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
                sounds[key] = { buffer: audioBuffer, source: null };
            });
            await Promise.all(promises);
            
        } catch (error) {
            console.error("Failed to initialize Web Audio API:", error);
        }
    }

    /**
     * Plays a sound from the loaded audio buffers.
     * @param {string} name - The name of the sound to play.
     * @param {boolean} loop - Whether the sound should loop.
     * @param {boolean} isMusic - Indicates if the sound is background music.
     */
    function playSound(name, loop = false, isMusic = false) {
        if (!audioContext || !sounds[name]) return;
        
        if (isMusic) {
            if (isMusicMuted) return; // Don't play music if muted
            stopCurrentMusic(); // Stop any other music
            currentMusic = name;
        }

        // Stop previous instance if it exists (for re-triggerable sounds)
        if (sounds[name].source) {
            sounds[name].source.stop();
        }

        const source = audioContext.createBufferSource();
        source.buffer = sounds[name].buffer;
        source.connect(audioContext.destination);
        source.loop = loop;
        source.start(0);
        sounds[name].source = source;
    }
    
    /**
     * Stops a specific sound.
     * @param {string} name - The name of the sound to stop.
     */
    function stopSound(name) {
        if (sounds[name] && sounds[name].source) {
            try {
               sounds[name].source.stop();
            } catch(e) {
                // Ignore errors if the source has already stopped
            }
            sounds[name].source = null;
        }
    }

    /**
     * Stops whatever background music is currently playing.
     */
    function stopCurrentMusic() {
        if (currentMusic) {
            stopSound(currentMusic);
            currentMusic = null;
        }
    }

    // --- Event Listeners ---

    /**
     * Handles the opening of the invitation.
     */
    openInviteBtn.addEventListener('click', async () => {
        await initAudio(); // Initialize audio on user gesture
        loadingScreen.style.transition = 'opacity 0.5s';
        loadingScreen.style.opacity = '0';
        setTimeout(() => {
            loadingScreen.classList.add('hidden');
            inviteCard.classList.remove('hidden');
            inviteCard.classList.add('visible');
            playSound('open');
            playSound('background', true, true);
        }, 500);
    });
    
    /**
     * Opens Google Maps with the event location.
     */
    mapBtn.addEventListener('click', () => {
        const address = "Estr. Dr. Plínio Casado, 4454 - Santo Antonio da Prata";
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
    });

    /**
     * Shows the confirmation modal.
     */
    confirmBtn.addEventListener('click', () => {
        confirmationModal.classList.remove('hidden');
        const count = parseInt(document.getElementById('guest-count').value || '1', 10);
        generateGuestDetails(count);
        document.getElementById('guest-instructions').textContent = `Preencha os dados de ${count} convidado(s).`;
    });
    
    /**
     * Shows the refusal modal.
     */
    refuseBtn.addEventListener('click', () => {
        refusalModal.classList.remove('hidden');
    });

    /**
     * Toggles background music mute state.
     */
    muteBtn.addEventListener('click', () => {
        isMusicMuted = !isMusicMuted;
        const icon = muteBtn.querySelector('i');
        if (isMusicMuted) {
            stopCurrentMusic();
            icon.classList.remove('fa-volume-high');
            icon.classList.add('fa-volume-xmark');
        } else {
            // Resume playing whatever music is appropriate for the current view
            if (adminPanel.classList.contains('hidden')) {
                playSound('background', true, true);
            } else {
                playSound('admin', true, true);
            }
            icon.classList.remove('fa-volume-xmark');
            icon.classList.add('fa-volume-high');
        }
    });
    
    /**
     * Prompts for admin password and opens the admin panel.
     */
    adminBtn.addEventListener('click', () => {
        const password = prompt("Digite a senha do painel administrativo:");
        if (password === ADMIN_PASSWORD) {
            playSound('admin', true, true);
            updateAdminLists();
            adminPanel.classList.remove('hidden');
        } else if (password) {
            alert("Senha incorreta!");
        }
    });

    /**
     * Closes any open modal.
     */
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal-container');
            modal.classList.add('hidden');
            if (modal.id === 'admin-panel') {
                playSound('background', true, true);
            }
        });
    });

    /**
     * Handles the confirmation form submission.
     */
    confirmationForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const guestName = document.getElementById('guest-name').value.trim();
        const guestCount = parseInt(document.getElementById('guest-count').value, 10);
        const details = Array.from(guestDetailsContainer.querySelectorAll('.guest-row')).map((row) => {
            const name = row.querySelector('.guest-name').value.trim();
            const type = row.querySelector('input[type="radio"]:checked').value;
            const ageInput = row.querySelector('.guest-age');
            const age = ageInput.style.display === 'none' ? null : parseInt(ageInput.value || '0', 10);
            return { name, type, age: type === 'crianca' ? age : null };
        });
        if (!guestName || guestCount <= 0 || details.length !== guestCount || details.some(d => !d.name || (d.type==='crianca' && (isNaN(d.age) || d.age<0)))) {
            alert('Por favor, preencha todos os nomes e idades das crianças corretamente.');
            return;
        }
        saveResponse(guestName, guestCount, 'confirmed', details);
        confirmationModal.classList.add('hidden');
        confirmationForm.reset();

        // Success feedback
        playSound('confirm');
        fireConfetti();
        const message = `🎉 Obrigado, ${guestName}! Estamos muito felizes que você e sua família vão participar da festa do NOAH! Vai ser incrível!! 🥳💖`;
        alert(message);
        
        // Generate WhatsApp link
        const whatsappMessage = `Olá! Confirmo presença na festa do Noah. Nome: ${guestName}, Total de pessoas: ${guestCount}.`;
        const whatsappUrl = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMBER}&text=${encodeURIComponent(whatsappMessage)}`;
        window.open(whatsappUrl, '_blank');
    });
    
    /**
     * Handles the refusal form submission.
     */
    refusalForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const guestName = document.getElementById('refusal-guest-name').value.trim();

        if (guestName) {
            saveResponse(guestName, 0, 'absent');
            refusalModal.classList.add('hidden');
            refusalForm.reset();

            playSound('refuse');
            alert(`😢 Sentiremos sua falta, ${guestName}. Esperamos que em uma próxima oportunidade possamos comemorar juntos! 💕`);
        }
    });

    // --- LocalStorage & Data Handling ---

    /**
     * Saves a guest's response to localStorage.
     * @param {string} name - Guest's name.
     * @param {number} count - Number of people attending (0 for absent).
     * @param {string} type - 'confirmed' or 'absent'.
     * @param {Array} details - Additional details for confirmed guests.
     */
    function saveResponse(name, count, type, details = []) {
        const responses = JSON.parse(localStorage.getItem('guestResponses')) || { confirmed: [], absent: [] };
        const newResponse = { id: Date.now(), name, count, details };
        
        // Remove from the other list if exists
        responses.confirmed = responses.confirmed.filter(r => r.name.toLowerCase() !== name.toLowerCase());
        responses.absent = responses.absent.filter(r => r.name.toLowerCase() !== name.toLowerCase());

        responses[type].push(newResponse);
        localStorage.setItem('guestResponses', JSON.stringify(responses));
    }
    
    /**
     * Deletes a response from localStorage.
     * @param {number} id - The ID of the response to delete.
     * @param {string} type - 'confirmed' or 'absent'.
     */
    function deleteResponse(id, type) {
        const responses = JSON.parse(localStorage.getItem('guestResponses')) || { confirmed: [], absent: [] };
        responses[type] = responses[type].filter(r => r.id !== id);
        localStorage.setItem('guestResponses', JSON.stringify(responses));
        updateAdminLists();
    }
    
    // --- Admin Panel Logic ---

    /**
     * Populates the admin panel lists with data from localStorage.
     */
    function updateAdminLists() {
        const responses = JSON.parse(localStorage.getItem('guestResponses')) || { confirmed: [], absent: [] };
        const confirmedList = document.getElementById('confirmed-list');
        const absentList = document.getElementById('absent-list');
        
        confirmedList.innerHTML = '';
        absentList.innerHTML = '';
        
        let totalPeople = 0;
        
        responses.confirmed.forEach(r => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${r.name} <strong>(${r.count} pessoas)</strong></span> <button class="delete-btn" data-id="${r.id}" data-type="confirmed"><i class="fa-solid fa-trash"></i></button>`;
            confirmedList.appendChild(li);
            totalPeople += r.count;
        });

        responses.absent.forEach(r => {
            const li = document.createElement('li');
            li.innerHTML = `<span>${r.name}</span> <button class="delete-btn" data-id="${r.id}" data-type="absent"><i class="fa-solid fa-trash"></i></button>`;
            absentList.appendChild(li);
        });

        document.getElementById('confirmed-count').textContent = responses.confirmed.length;
        document.getElementById('total-people-count').textContent = totalPeople;
        document.getElementById('absent-count').textContent = responses.absent.length;
        
        // Add event listeners to new delete buttons
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id, 10);
                const type = e.currentTarget.dataset.type;
                if (confirm('Tem certeza que deseja excluir este registro?')) {
                    deleteResponse(id, type);
                }
            });
        });
    }

    // Admin Panel Tab switching
    document.querySelectorAll('.tab-link').forEach(tab => {
        tab.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            document.querySelectorAll('.tab-link').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            e.target.classList.add('active');
            document.getElementById(tabName).classList.add('active');
        });
    });
    
    // Admin Panel Actions
    document.getElementById('print-list-btn').addEventListener('click', () => window.print());
    
    document.getElementById('export-list-btn').addEventListener('click', () => {
        const responses = JSON.parse(localStorage.getItem('guestResponses')) || { confirmed: [], absent: [] };
        let text = `*Lista de Presença - Aniversário do Noah*\n\n`;
        text += `*CONFIRMADOS (${responses.confirmed.length})*:\n`;
        let total = 0;
        responses.confirmed.forEach(r => {
            text += `- ${r.name} (${r.count} pessoas)\n`;
            total += r.count;
        });
        text += `\n*Total de pessoas:* ${total}\n\n`;
        
        text += `*AUSENTES (${responses.absent.length})*:\n`;
        responses.absent.forEach(r => {
            text += `- ${r.name}\n`;
        });
        
        const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
        window.open(whatsappUrl, '_blank');
    });

    // --- Effects ---

    /**
     * Fires the canvas-confetti animation.
     */
    function fireConfetti() {
        playSound('confetti');
        const count = 200;
        const defaults = { origin: { y: 0.7 } };

        function fire(particleRatio, opts) {
            confetti({
                ...defaults,
                ...opts,
                particleCount: Math.floor(count * particleRatio)
            });
        }

        fire(0.25, { spread: 26, startVelocity: 55 });
        fire(0.2, { spread: 60 });
        fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
        fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
        fire(0.1, { spread: 120, startVelocity: 45 });
    }

    // --- Guest Details Generation ---

    /**
     * Generates guest details form based on the number of guests.
     * @param {number} count - Number of guests to generate.
     */
    function generateGuestDetails(count) {
        guestDetailsContainer.innerHTML = '';
        for (let i = 1; i <= count; i++) {
            const row = document.createElement('div');
            row.className = 'guest-row';
            row.innerHTML = `
                <input class="guest-name" type="text" placeholder="Nome do convidado ${i}" required>
                <label><input type="radio" name="type-${i}" value="adulto" checked> Adulto</label>
                <label><input type="radio" name="type-${i}" value="crianca"> Criança</label>
                <input class="guest-age" type="number" min="0" placeholder="Idade" style="display:none">
            `;
            row.querySelectorAll(`input[name="type-${i}"]`).forEach(r => {
                r.addEventListener('change', () => {
                    row.querySelector('.guest-age').style.display = r.value === 'crianca' && r.checked ? '' : 'none';
                });
            });
            guestDetailsContainer.appendChild(row);
        }
    }

    // --- Guest Count Input Handling ---

    /**
     * Handles input changes for guest count.
     */
    document.getElementById('guest-count').addEventListener('input', (e) => {
        const n = Math.max(1, parseInt(e.target.value || '1', 10));
        e.target.value = n;
        generateGuestDetails(n);
        const gi = document.getElementById('guest-instructions');
        if (gi) gi.textContent = `Preencha os dados de ${n} convidado(s).`;
    });
});