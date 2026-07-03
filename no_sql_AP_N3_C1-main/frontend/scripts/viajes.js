window.onload = function () {
    obtenerViajes();
};

async function obtenerViajes() {
    try {
        const respuesta = await fetch('http://localhost:3000/viajes');
        const viajes = await respuesta.json();

        console.log(viajes);

        new DataTable('#tablaViajes', {
            data: viajes,
            columns: [
                { data: 'usuarioInfo.nombre' },
                { data: 'usuarioInfo.rut' },
                { data: 'destino' },
                { data: 'pais' },
                { data: 'fechaInicio' },
                { data: 'fechaFin' },
                { data: 'presupuesto' },
                { data: 'motivo' },
                { data: 'transporte' },
                { data: 'hospedaje' },
                { data: 'estado' }
            ],
            columnDefs: [
                {
                    targets: [4, 5],
                    render: function(data) {
                        return new Date(data).toLocaleDateString('es-CL');
                    }
                }
            ]
        });
    } catch (error) {
        console.log('Error: ', error);
    }
};