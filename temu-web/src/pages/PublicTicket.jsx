import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const PublicTicket = () => {
  const { ticketNumber } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTicket();
  }, [ticketNumber]);

  const fetchTicket = async () => {
    try {
      // Public endpoint - no auth required
      const response = await axios.get(
        `http://localhost:8000/api/public-ticket/${ticketNumber}`,
      );
      setTicket(response.data);
    } catch (err) {
      setError("Ticket not found");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="text-xl text-gray-600">Loading...</div>
        </div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="text-2xl text-red-600 mb-2">⚠️</div>
          <div className="text-xl text-gray-600">
            {error || "Ticket not found"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-blue-600 px-6 py-4">
            <h1 className="text-2xl font-bold text-white">
              Traffic Violation Ticket
            </h1>
            <p className="text-blue-100 mt-1">Official Receipt</p>
          </div>

          <div className="p-6">
            <div className="text-center mb-6">
              <div className="text-sm text-gray-500">Ticket Number</div>
              <div className="text-2xl font-mono font-bold text-gray-800">
                {ticket.ticket_number}
              </div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-semibold mt-2 ${
                  ticket.status === "paid"
                    ? "bg-green-100 text-green-700"
                    : ticket.status === "issued"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-gray-100 text-gray-700"
                }`}
              >
                {ticket.status.toUpperCase()}
              </span>
            </div>

            <div className="border-t border-b border-gray-200 py-4 mb-4">
              <h2 className="font-semibold text-gray-700 mb-2">
                Violator Information
              </h2>
              <p className="text-gray-600">
                {ticket.violator?.firstname} {ticket.violator?.lastname}
              </p>
              <p className="text-sm text-gray-500">
                License: {ticket.violator?.license}
              </p>
            </div>

            <div className="border-b border-gray-200 py-4 mb-4">
              <h2 className="font-semibold text-gray-700 mb-2">
                Vehicle Information
              </h2>
              <p className="text-gray-600">{ticket.vehicle?.platenumber}</p>
              <p className="text-sm text-gray-500">
                Owner: {ticket.vehicle?.owner}
              </p>
            </div>

            <div className="border-b border-gray-200 py-4 mb-4">
              <h2 className="font-semibold text-gray-700 mb-2">
                Violation Details
              </h2>
              <p className="text-gray-600">
                {ticket.violation?.violation_name}
              </p>
              <p className="text-lg font-bold text-red-600 mt-1">
                Fine: ₱{ticket.violation?.fine_amount?.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                Location: {ticket.location}
              </p>
              <p className="text-sm text-gray-500">
                Date: {new Date(ticket.violation_datetime).toLocaleString()}
              </p>
            </div>

            <div className="py-4">
              <h2 className="font-semibold text-gray-700 mb-2">
                Enforcer Information
              </h2>
              <p className="text-gray-600">
                {ticket.enforcer?.firstname} {ticket.enforcer?.lastname}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 text-center text-sm text-gray-500">
              <p>
                This is an official traffic violation ticket issued by TEMU El
                Salvador City
              </p>
              <p className="mt-1">
                For questions or concerns, please contact TEMU office
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicTicket;
