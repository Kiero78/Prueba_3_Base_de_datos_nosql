window.onload = function () {
    obtenerUsuarios();
};

async function obtenerUsuarios() {
    try {
        const respuesta = await fetch('http://localhost:3000/usuarios');
        const usuarios = await respuesta.json();

        console.log(usuarios);

        const selectUsuario = document.getElementById('selectUsuario');
        usuarios.forEach(usuario => {
            const option = document.createElement('option');
            option.value = usuario._id;
            option.text = `${usuario.nombre} (${usuario.rut})`;
            selectUsuario.appendChild(option);
        });
    } catch (error) {
        console.log('Error al obtener usuarios: ', error);
    }
}

function validarCampo(campo) {
    if (campo.value == '') {
        campo.classList.add('is-invalid', 'alerta');
        return false
    } else {
        campo.classList.remove('is-invalid', 'alerta');
        campo.classList.add('is-valid');
        return true
    }
}

function validarFormularioViaje() {
    let usuario = document.getElementById('selectUsuario');
    let destino = document.getElementById('inputDestino');
    let pais = document.getElementById('inputPais');
    let fechaInicio = document.getElementById('inputFechaInicio');
    let fechaFin = document.getElementById('inputFechaFin');
    let estado = document.getElementById('selectEstado');
    let formularioValido = true;

    if (!validarCampo(usuario)) {
        formularioValido = false;
    }

    if (!validarCampo(destino)) {
        formularioValido = false;
    }

    if (!validarCampo(pais)) {
        formularioValido = false;
    }

    if (!validarCampo(fechaInicio)) {
        formularioValido = false;
    }

    if (!validarCampo(fechaFin)) {
        formularioValido = false;
    }

    // Validar que fechaFin sea posterior a fechaInicio
    if (new Date(fechaFin.value) <= new Date(fechaInicio.value)) {
        alert('La fecha de fin debe ser posterior a la fecha de inicio.');
        fechaFin.classList.add('is-invalid', 'alerta');
        formularioValido = false;
    }

    if (formularioValido) {
        alert('Datos ingresados correctamente, enviando al servidor...');

        const formulario = document.getElementById('registroViajeForm');
        const datosFormulario = new FormData(formulario);
        const data = Object.fromEntries(datosFormulario.entries());

        const enviarDatos = async () => {
            try {
                const respuesta = await fetch('http://localhost:3000/guardarViaje', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(data)
                });

                const info = await respuesta.json();
                console.log('Viaje guardado correctamente: ', info);
                if (respuesta.ok) {
                    formulario.reset();
                    window.location.href = './viajes.html';
                }
            }
            catch (error) {
                console.log('Error al guardar el viaje: ', error);
            }
        }
        enviarDatos();
    } else {
        alert('Complete todos los datos requeridos antes de enviar el formulario.')
    }
}